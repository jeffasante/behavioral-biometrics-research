export interface BotSignals {
  webdriver: boolean;
  gpu_renderer: string;
  gpu_vendor: string;
  iframe_webdriver_leak: boolean;
  notification_permission: string;
  user_agent: string;
  screen_width: number;
  screen_height: number;
  mouse_movements?: number[][];
}

export const runBotChecks = async (): Promise<BotSignals> => {
  const signals: Partial<BotSignals> = {};

  // 1. The Classic Check
  // @ts-ignore
  signals.webdriver = !!navigator.webdriver;

  // 2. The WebGL Fingerprint
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl");
  if (gl) {
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    if (debugInfo) {
      signals.gpu_vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
      signals.gpu_renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
    } else {
      signals.gpu_vendor = "unknown";
      signals.gpu_renderer = "unknown";
    }
  } else {
    signals.gpu_vendor = "no_webgl";
    signals.gpu_renderer = "no_webgl";
  }

  // 3. The "Stealth" Plugin Trap (Iframe Injection)
  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  document.body.appendChild(iframe);

  // In a real browser, these should match. In a bad bot script, they might differ.
  // @ts-ignore
  signals.iframe_webdriver_leak = !!(iframe.contentWindow?.navigator as any)
    .webdriver;

  document.body.removeChild(iframe);

  // 4. Permissions API
  try {
    const result = await navigator.permissions.query({ name: "notifications" });
    signals.notification_permission = result.state;
  } catch (e) {
    signals.notification_permission = "error";
  }

  // 5. Basic Info
  signals.user_agent = navigator.userAgent;
  signals.screen_width = window.screen.width;
  signals.screen_height = window.screen.height;

  return signals as BotSignals;
};

// New function to track mouse movements
export const trackMouseMovements = (): Promise<number[][]> => {
  return new Promise((resolve) => {
    const movements: number[][] = [];
    const startTime = Date.now();

    const handler = (e: MouseEvent) => {
      movements.push([e.clientX, e.clientY, Date.now() - startTime]);
    };

    document.addEventListener('mousemove', handler);

    // Capture for 2 seconds or until we have enough data
    setTimeout(() => {
      document.removeEventListener('mousemove', handler);
      resolve(movements);
    }, 2000);
  });
};
