# Headless Hunter: Browser Fingerprinting & Behavioral Biometrics Lab

![Final Results](final-results.png)

## Abstract

**Headless Hunter** is a research project and security playground designed to analyze the effectiveness of modern "Stealth" automation plugins against OS-level signal extraction and behavioral analysis. The project demonstrates how standard evasion techniques (like `puppeteer-extra-plugin-stealth`) can be detected through low-level inconsistencies in WebGL rendering, iframe property leakage, and screen dimension anomalies.

## The Hypothesis

Standard stealth plugins primarily focus on patching high-level JavaScript properties like `navigator.webdriver`. However, they often fail to mask:

1.  **Low-level rendering signals**: Inconsistencies in WebGL vendor strings (e.g., SwiftShader vs. real GPU).
2.  **Contextual leakage**: Properties that are patched in the main window but leak through newly created iframes.
3.  **Environment anomalies**: Screen resolutions and viewport dimensions typical of headless server environments (e.g., 800x600).

## Methodology

The system consists of three components designed to simulate a "Red Team vs. Blue Team" scenario:

1.  **The Trap (Client - React/TypeScript)**: A frontend application that silently runs a suite of fingerprinting tests:

    - **WebGL Fingerprinting**: Extracts the `UNMASKED_VENDOR_WEBGL` and `UNMASKED_RENDERER_WEBGL` to identify software renderers.
    - **Iframe Injection**: Creates a hidden iframe to check if `navigator.webdriver` is patched in all contexts.
    - **Permission Analysis**: Checks for inconsistent permission states (e.g., Notification permissions) common in headless environments.

2.  **The Analyst (Server - Go)**: A high-performance backend that aggregates signals and calculates a "Trust Score." It applies heuristic logic to flag suspicious combinations of signals (e.g., "User claims to be on Mac but uses SwiftShader").

3.  **The Attacker (Node.js)**: A suite of automation scripts using Puppeteer, Playwright, and Selenium to test the detection logic.

## Tech Stack

### Defense (The Trap & Analyst)

- **Frontend**: React, TypeScript, Vite
- **Styling**: CSS Modules (Custom "Editorial" Design System)
- **Backend**: Go (Golang) - chosen for high-performance signal processing
- **Fingerprinting**: Custom WebGL & Canvas implementations (no external libraries)

### Offense (The Red Team)

- **Puppeteer**: With `puppeteer-extra-plugin-stealth`
- **Playwright**: Modern automation framework testing
- **Selenium**: Legacy bot testing
- **Inquirer.js**: CLI interface for the attack console

## The Findings

Our research confirmed that while "Stealth" plugins successfully hide the `navigator.webdriver` flag in the main window, they are detectable through secondary signals.

### 1. The "Stealth" Plugin Failure

We launched an attack using `puppeteer-extra-plugin-stealth`. While it bypassed the basic webdriver check, it was flagged by our system.

**Attack Log:**

```bash
Starting Stealth Bot...
Navigating to target...
Clicking "Run Analysis"...

--- ATTACK REPORT ---
Trust Score: 70
Verdict: new
Detection Reasons:
- Suspicious screen resolution (800x600 default)
```

**Analysis:** The bot failed to emulate a realistic screen resolution, a common oversight in automated scripts.

### 2. The Selenium "Smoking Gun"

Standard Selenium bots were immediately identified with a negative trust score.

**Attack Log:**

```bash
Starting Selenium Bot...
Navigating to target...
Clicking "Run Analysis"...

--- ATTACK REPORT ---
Trust Score: -50
Verdict: BOT DETECTED
Detection Reasons:
- Stealth plugin detected via Iframe injection (navigator.webdriver leaked)
- navigator.webdriver flag is true
- Suspicious screen resolution (800x600 default)
```

**Analysis:** Selenium failed to hide the `navigator.webdriver` flag, and our "Iframe Injection" technique confirmed the leak.

### 3. The Brave Browser Control

To verify false positive rates, we tested against a legitimate Brave Browser instance.

**Result:**

```bash
Starting Brave Browser Bot...
--- ATTACK REPORT ---
Trust Score: 100
Verdict: new
No flags raised!
```

**Analysis:** The system correctly identified the privacy-focused Brave browser as human, validating the precision of the detection logic.

### 4. Behavioral Analysis (Cursor Entropy)

We implemented a behavioral check to analyze mouse movement patterns. Bots often teleport the cursor or move in perfect straight lines, whereas humans generate "noisy" curves.

![Unnatural Mouse Movement](unatural-mouse-movement.png)

**Detection Code (Server):**

```go
// 6. Mouse Movement Analysis (Entropy)
// Real humans generate hundreds of events in 2 seconds. Bots often generate 0 or very few.
if len(s.MouseMovements) < 10 {
    score += 40
    reasons = append(reasons, fmt.Sprintf("Unnatural mouse movement (only %d events captured)", len(s.MouseMovements)))
}
```

## Technical Deep Dive: Why `navigator.webdriver = false` is not enough

Many bot developers believe that simply setting `Object.defineProperty(navigator, 'webdriver', { get: () => false })` is sufficient to evade detection. This project proves otherwise.

### The Iframe Leak Technique

Stealth plugins often patch the `window` object they are injected into. However, if the page creates a _new_ iframe, that iframe gets a fresh `window` object that may not be patched.

**Detection Code (Client):**

```typescript
// The "Stealth" Plugin Trap
const iframe = document.createElement("iframe");
iframe.style.display = "none";
document.body.appendChild(iframe);

// In a real browser, these should match. In a bad bot script, they might differ.
// If the main window says false, but the iframe says true -> BUSTED.
signals.iframe_webdriver_leak = !!(iframe.contentWindow?.navigator as any)
  .webdriver;
```

### WebGL & Hardware Fingerprinting

Headless browsers running on cloud servers (AWS, GCP) typically do not have access to a dedicated GPU. They rely on software renderers like Google SwiftShader or Mesa llvmpipe.

**Detection Code (Server):**

```go
// Check for GPU Software Rendering (Common in Headless Linux)
if strings.Contains(s.GpuRenderer, "SwiftShader") || strings.Contains(s.GpuRenderer, "llvmpipe") {
    score += 50
    reasons = append(reasons, fmt.Sprintf("Headless GPU detected (%s)", s.GpuRenderer))
}
```

## How to Run

1.  **Start the Server:**

    ```bash
    cd server
    go run main.go
    ```

2.  **Start the Client:**

    ```bash
    cd client
    npm run dev
    ```

3.  **Launch an Attack:**
    ```bash
    cd attacker
    node menu.mjs
    ```
