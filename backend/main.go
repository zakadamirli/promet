package main

import (
	"log"
	"net/http"
	"promet/backend/config"
	"promet/backend/loadtest"

	"github.com/gin-gonic/gin"
)

type TestParameters struct {
	TargetURL     string `json:"targetUrl"`
	Method        string `json:"method"`
	Concurrency   int    `json:"concurrency"`
	TotalRequests int    `json:"totalRequests"`
	RunByUserID   string `json:"runByUserId"`
	JsonData      string `json:"jsonData"`
}

func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

func runTestHandler(c *gin.Context) {
	var params config.TestConfig

	if err := c.ShouldBindJSON(&params); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON format", "details": err.Error()})
		return
	}
	log.Printf("INFO: Request method selected by the front-end: %s", params.Method)

	log.Printf("Test Started | Target: %s, Method: %s, Concurrency: %d, Total Requests: %d",
		params.TargetURL, params.Method, params.Concurrency, params.TotalRequests)

	if params.Method == "POST" && params.JsonData != "" {
		log.Printf("POST Data received: %s...", params.JsonData[0:min(len(params.JsonData), 50)])
	}

	log.Printf("Load Test Started | Target: %s, Total Requests: %d", params.TargetURL, params.TotalRequests)

	metrics := loadtest.RunLoadTest(params)

	log.Printf("Load Test Finished | Total Time: %.2fs, Avg Response Time: %.2fms", metrics.TotalTime, metrics.AvgResponseTime)

	c.JSON(http.StatusOK, metrics)
}

func main() {
	gin.SetMode(gin.ReleaseMode)
	router := gin.Default()

	router.Use(corsMiddleware())

	router.POST("/api/run-test", runTestHandler)

	port := "8080"
	log.Printf("Go Server Started | Listening on http://localhost:%s ...", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Server startup error: %v", err)
	}
}
