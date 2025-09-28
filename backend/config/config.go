package config

type TestConfig struct {
	TargetURL     string `json:"targetUrl"`
	Method        string `json:"method"`
	Concurrency   int    `json:"concurrency"`
	TotalRequests int    `json:"totalRequests"`
	RunByUserID   string `json:"runByUserId"`
	JsonData      string `json:"jsonData"`
}

type RequestResult struct {
	TimeInMs float64
	Success  bool
}

type TestMetrics struct {
	TotalRequests   int     `json:"totalRequests"`
	TotalSuccess    int     `json:"totalSuccess"`
	TotalFailure    int     `json:"totalFailure"`
	TotalTime       float64 `json:"totalTime"`
	AvgResponseTime float64 `json:"avgResponseTime"`
	TPS             float64 `json:"tps"` //Transactions Per Second
	SuccessRate     float64 `json:"successRate"`
	FailureRate     float64 `json:"failureRate"`
}
