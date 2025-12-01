package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"
)

type Signals struct {
	Webdriver              bool    `json:"webdriver"`
	GpuRenderer            string  `json:"gpu_renderer"`
	GpuVendor              string  `json:"gpu_vendor"`
	IframeWebdriverLeak    bool    `json:"iframe_webdriver_leak"`
	NotificationPermission string  `json:"notification_permission"`
	UserAgent              string  `json:"user_agent"`
	ScreenWidth            int     `json:"screen_width"`
	ScreenHeight           int     `json:"screen_height"`
	MouseMovements         [][]int `json:"mouse_movements"`
}

type DetectionResponse struct {
	Score   int      `json:"score"`
	Reasons []string `json:"reasons"`
	IsBot   bool     `json:"is_bot"`
}

func enableCors(w *http.ResponseWriter) {
	(*w).Header().Set("Access-Control-Allow-Origin", "*")
	(*w).Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	(*w).Header().Set("Access-Control-Allow-Headers", "Content-Type")
}

func detectionHandler(w http.ResponseWriter, r *http.Request) {
	enableCors(&w)
	if r.Method == "OPTIONS" {
		return
	}

	var s Signals
	err := json.NewDecoder(r.Body).Decode(&s)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	score := 0
	reasons := []string{}

	// 1. Check for GPU Software Rendering (Common in Headless Linux)
	// SwiftShader is Google's software GL implementation used in Chrome headless
	// llvmpipe is common in other headless Linux environments
	if strings.Contains(s.GpuRenderer, "SwiftShader") || strings.Contains(s.GpuRenderer, "llvmpipe") {
		score += 50
		reasons = append(reasons, fmt.Sprintf("Headless GPU detected (%s)", s.GpuRenderer))
	}

	// 2. Check for the Iframe Slip-up
	// Many stealth plugins patch the main window but forget iframes
	if s.IframeWebdriverLeak {
		score += 100
		reasons = append(reasons, "Stealth plugin detected via Iframe injection (navigator.webdriver leaked)")
	}

	// 3. The Classic Check
	if s.Webdriver {
		score += 20
		reasons = append(reasons, "navigator.webdriver flag is true")
	}

	// 4. Permission Inconsistencies
	// Headless chrome often has 'denied' or 'prompt' in weird states for notifications
	// This is a weak signal but useful in aggregate
	if s.NotificationPermission == "denied" && !strings.Contains(s.UserAgent, "Firefox") {
		// Chrome usually prompts, unless explicitly blocked. Headless often denies.
		// score += 10 // keeping low weight
	}

	// 5. Screen Dimensions
	if s.ScreenWidth == 800 && s.ScreenHeight == 600 {
		score += 30
		reasons = append(reasons, "Suspicious screen resolution (800x600 default)")
	}

	// 6. Mouse Movement Analysis (Entropy)
	// Real humans generate hundreds of events in 2 seconds. Bots often generate 0 or very few.
	if len(s.MouseMovements) < 10 {
		score += 40
		reasons = append(reasons, fmt.Sprintf("Unnatural mouse movement (only %d events captured)", len(s.MouseMovements)))
	}

	isBot := score >= 50

	response := DetectionResponse{
		Score:   score,
		Reasons: reasons,
		IsBot:   isBot,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)

	log.Printf("Analyzed Request: Score=%d, Bot=%v, Reasons=%v", score, isBot, reasons)
}

func main() {
	http.HandleFunc("/detect", detectionHandler)
	fmt.Println("Headless Hunter Server running on :8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
