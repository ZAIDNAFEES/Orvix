export interface ClientMetadata {
  browser: string;
  browserVersion: string;
  operatingSystem: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  screenResolution: string;
  language: string;
  timezone: string;
  colorScheme: 'dark' | 'light';
  appVersion: string;
  ipAddress?: string;
  country?: string;
  region?: string;
  city?: string;
}

/**
 * Safely parses non-sensitive client metadata from browser capabilities
 */
export function getClientMetadata(): ClientMetadata {
  if (typeof window === 'undefined') {
    return {
      browser: 'Unknown',
      browserVersion: '0',
      operatingSystem: 'Unknown',
      deviceType: 'desktop',
      screenResolution: '1920x1080',
      language: 'en-US',
      timezone: 'UTC',
      colorScheme: 'dark',
      appVersion: '1.0.0',
    };
  }

  const ua = navigator.userAgent;
  let browser = 'Chrome';
  let browserVersion = '100.0';

  if (ua.includes('Firefox/')) {
    browser = 'Firefox';
    browserVersion = ua.split('Firefox/')[1]?.split(' ')[0] || '';
  } else if (ua.includes('Edg/')) {
    browser = 'Edge';
    browserVersion = ua.split('Edg/')[1]?.split(' ')[0] || '';
  } else if (ua.includes('Safari/') && !ua.includes('Chrome/')) {
    browser = 'Safari';
    browserVersion = ua.split('Version/')[1]?.split(' ')[0] || '';
  } else if (ua.includes('Chrome/')) {
    browser = 'Chrome';
    browserVersion = ua.split('Chrome/')[1]?.split(' ')[0] || '';
  }

  let operatingSystem = 'Windows';
  if (ua.includes('Mac OS')) operatingSystem = 'macOS';
  else if (ua.includes('Linux')) operatingSystem = 'Linux';
  else if (ua.includes('Android')) operatingSystem = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) operatingSystem = 'iOS';

  const width = window.screen?.width || window.innerWidth || 1920;
  const height = window.screen?.height || window.innerHeight || 1080;
  const isMobile = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTablet = /iPad|Macintosh/i.test(ua) && 'ontouchend' in document;

  const deviceType: 'mobile' | 'tablet' | 'desktop' = isMobile
    ? 'mobile'
    : isTablet
    ? 'tablet'
    : 'desktop';

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    browser,
    browserVersion,
    operatingSystem,
    deviceType,
    screenResolution: `${width}x${height}`,
    language: navigator.language || 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    colorScheme: prefersDark ? 'dark' : 'light',
    appVersion: '1.0.0',
  };
}

/**
 * Fetches public IP and geo location asynchronously without blocking app load or login
 */
export async function fetchNetworkMetadata(): Promise<{
  ipAddress?: string;
  country?: string;
  region?: string;
  city?: string; }> {
  try {
    const res = await fetch('https://ipapi.co/json/', {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        ipAddress: data.ip,
        country: data.country_name,
        region: data.region,
        city: data.city,
      };
    }
  } catch (err) {
    // Graceful fallback to ipify
    try {
      const res = await fetch('https://api.ipify.org?format=json', {
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) {
        const data = await res.json();
        return { ipAddress: data.ip };
      }
    } catch (e) {
      // Quiet fail - network details are optional metadata
    }
  }
  return {};
}
