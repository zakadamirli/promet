package loadtest

import (
	"fmt"
	"io"
	"net/http"
	"promet/backend/config"
	"sync"
	"time"
)

var client = &http.Client{
	Timeout: 30 * time.Second,
}

func RunLoadTest(cfg config.TestConfig) config.TestMetrics {
	resultsChan := make(chan config.RequestResult, cfg.TotalRequests)

	semaphore := make(chan struct{}, cfg.Concurrency)

	var wg sync.WaitGroup

	startTime := time.Now()

	for i := 0; i < cfg.TotalRequests; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			semaphore <- struct{}{}

			result := executeRequest(cfg.TargetURL, cfg.Method)

			resultsChan <- result

			<-semaphore
		}()
	}

	wg.Wait()

	close(resultsChan)

	totalTime := time.Since(startTime)

	return calculateMetrics(resultsChan, totalTime, cfg.TotalRequests)
}

func executeRequest(url, method string) config.RequestResult {
	start := time.Now()
	success := false

	req, err := http.NewRequest(method, url, nil)
	if err != nil {
		return config.RequestResult{TimeInMs: 0, Success: false}
	}

	resp, err := client.Do(req)

	if err == nil {
		if resp.StatusCode >= 200 && resp.StatusCode < 300 {
			success = true
		} else {
			fmt.Printf(" [ERROR] Status: %d, URL: %s\n", resp.StatusCode, url)
		}
		_, _ = io.Copy(io.Discard, resp.Body)
		err := resp.Body.Close()
		if err != nil {
			return config.RequestResult{}
		}
	} else {
		fmt.Printf(" [ERROR] Network error: %s, URL: %s\n", err.Error(), url)
	}

	duration := time.Since(start)
	return config.RequestResult{
		TimeInMs: float64(duration.Milliseconds()),
		Success:  success,
	}
}

func calculateMetrics(resultsChan <-chan config.RequestResult, totalTime time.Duration, totalRequests int) config.TestMetrics {
	var totalSuccess int
	var totalFailure int
	var totalLatency float64

	for result := range resultsChan {
		if result.Success {
			totalSuccess++
		} else {
			totalFailure++
		}
		totalLatency += result.TimeInMs
	}

	totalTimeSeconds := totalTime.Seconds()

	metrics := config.TestMetrics{
		TotalRequests: totalRequests,
		TotalSuccess:  totalSuccess,
		TotalFailure:  totalFailure,
		TotalTime:     totalTimeSeconds,
	}

	if totalRequests > 0 {
		metrics.AvgResponseTime = totalLatency / float64(totalRequests)
		metrics.SuccessRate = (float64(totalSuccess) / float64(totalRequests)) * 100
		metrics.FailureRate = (float64(totalFailure) / float64(totalRequests)) * 100
	}

	if totalTimeSeconds > 0 {
		metrics.TPS = float64(totalRequests) / totalTimeSeconds
	}

	return metrics
}
