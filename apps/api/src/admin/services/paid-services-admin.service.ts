import { Injectable, Logger } from '@nestjs/common';

interface ServiceQuota {
  used: number;
  limit: number;
  unit: string;
  period: string;
}

interface ServiceConfig {
  name: string;
  displayName: string;
  category: 'payment' | 'sms' | 'email' | 'moderation' | 'monitoring';
  website: string;
  dashboardUrl: string;
  description: string;
  plan: string;
  monthlyCost: string;
  billingCycle: 'monthly' | 'annual' | 'pay-as-you-go' | 'per-transaction';
  pricingTier: 'free' | 'freemium' | 'paid';
  providerEnvKey?: string;
  providerEnvValue?: string;
  contractStartDate?: string;
  nextPaymentDate?: string;
  apiKeyExpiry?: string;
  usageLimits?: string;
  notes?: string;
}

interface ServiceStatus {
  name: string;
  displayName: string;
  category: 'payment' | 'sms' | 'email' | 'moderation' | 'monitoring';
  status: 'online' | 'offline' | 'not_configured';
  responseTimeMs?: number;
  error?: string;
  quota?: ServiceQuota;
  details?: Record<string, string | number>;
  website: string;
  dashboardUrl: string;
  description: string;
  plan: string;
  monthlyCost: string;
  billingCycle: string;
  pricingTier: 'free' | 'freemium' | 'paid';
  isActiveProvider: boolean;
  contractStartDate?: string;
  nextPaymentDate?: string;
  apiKeyExpiry?: string;
  usageLimits?: string;
  notes?: string;
}

export interface PaidServicesResponse {
  services: ServiceStatus[];
  checkedAt: string;
}

const SERVICE_CONFIGS: Record<string, Omit<ServiceConfig, 'name' | 'displayName' | 'category'>> = {
  kapitalbank: {
    website: 'https://kapitalbank.az',
    dashboardUrl: 'https://e-commerce.kapitalbank.az',
    description: 'Onlayn kart ödənişləri (Visa/Mastercard)',
    plan: 'Production',
    monthlyCost: '~1.5-2.5% komissiya',
    billingCycle: 'per-transaction',
    pricingTier: 'paid',
    providerEnvKey: 'PAYMENT_PROVIDER',
    providerEnvValue: 'kapitalbank',
    notes: 'Hər əməliyyatdan MDR komissiya tutulur',
  },
  twilio: {
    website: 'https://www.twilio.com',
    dashboardUrl: 'https://console.twilio.com',
    description: 'SMS OTP göndərmə (beynəlxalq)',
    plan: 'Pay as you go',
    monthlyCost: '~$0.0075/SMS',
    billingCycle: 'pay-as-you-go',
    pricingTier: 'paid',
    providerEnvKey: 'SMS_PROVIDER',
    providerEnvValue: 'twilio',
    usageLimits: 'Hesab balansı ilə məhdudlaşır',
    notes: 'Alternativ: AWS SNS, Azercell',
  },
  sns: {
    website: 'https://aws.amazon.com/sns/',
    dashboardUrl: 'https://console.aws.amazon.com/sns/',
    description: 'SMS OTP göndərmə (AWS alternativ)',
    plan: 'Pay as you go',
    monthlyCost: '~$0.00645/SMS',
    billingCycle: 'pay-as-you-go',
    pricingTier: 'paid',
    providerEnvKey: 'SMS_PROVIDER',
    providerEnvValue: 'sns',
    usageLimits: 'Xərc limiti konfiqurasiya olunur',
    notes: 'Alternativ: Twilio, Azercell',
  },
  sendgrid: {
    website: 'https://sendgrid.com',
    dashboardUrl: 'https://app.sendgrid.com',
    description: 'Transaksiya e-poçtları göndərmə',
    plan: 'Free → Essentials',
    monthlyCost: 'Pulsuz: 100/gün, Ödənişli: $14.95/ay',
    billingCycle: 'monthly',
    pricingTier: 'freemium',
    providerEnvKey: 'EMAIL_PROVIDER',
    providerEnvValue: 'sendgrid',
    usageLimits: 'Pulsuz: 100 e-poçt/gün',
    notes: 'Alternativ: AWS SES',
  },
  ses: {
    website: 'https://aws.amazon.com/ses/',
    dashboardUrl: 'https://console.aws.amazon.com/ses/',
    description: 'E-poçt göndərmə (AWS alternativ)',
    plan: 'Pay as you go',
    monthlyCost: '$0.10/1000 e-poçt',
    billingCycle: 'monthly',
    pricingTier: 'paid',
    providerEnvKey: 'EMAIL_PROVIDER',
    providerEnvValue: 'ses',
    usageLimits: 'Sandbox: 200/gün, Production: limitsiz',
    notes: 'Alternativ: SendGrid',
  },
  openai: {
    website: 'https://platform.openai.com',
    dashboardUrl: 'https://platform.openai.com/usage',
    description: 'Yalnız mətn moderasiyası (başlıq, təsvir). Şəkil/video üçün Sightengine istifadə olunur',
    plan: 'Free (Moderation API)',
    monthlyCost: '$0',
    billingCycle: 'monthly',
    pricingTier: 'free',
    usageLimits: 'Limitsiz — Moderation API tamamilə pulsuz',
  },
  sightengine: {
    website: 'https://sightengine.com',
    dashboardUrl: 'https://dashboard.sightengine.com',
    description: 'Şəkil + video moderasiyası. Fallback: NSFW.js (lokal, pulsuz)',
    plan: 'Free → Paid',
    monthlyCost: 'Pulsuz: 500/ay, Sonra: $0.0009/sorğu',
    billingCycle: 'monthly',
    pricingTier: 'freemium',
    usageLimits: '500 sorğu/ay (şəkil + video birlikdə)',
    notes: '500 limitdən sonra ödənişli. NSFW.js lokal fallback mövcuddur',
  },
  sentry: {
    website: 'https://sentry.io',
    dashboardUrl: 'https://sentry.io/organizations/',
    description: 'Xəta izləmə və performans monitorinqi',
    plan: 'Developer (pulsuz)',
    monthlyCost: '$0',
    billingCycle: 'monthly',
    pricingTier: 'free',
    usageLimits: '5K xəta/ay, 10K tranzaksiya/ay',
  },
};

@Injectable()
export class PaidServicesAdminService {
  private readonly logger = new Logger(PaidServicesAdminService.name);
  private cache: { data: PaidServicesResponse; expiresAt: number } | null =
    null;
  private readonly CACHE_TTL_MS = 30_000;
  private readonly CHECK_TIMEOUT_MS = 5_000;

  async checkAllServices(): Promise<PaidServicesResponse> {
    if (this.cache && Date.now() < this.cache.expiresAt) {
      return this.cache.data;
    }

    const checks = await Promise.allSettled([
      this.checkKapitalBank(),
      this.checkTwilio(),
      this.checkSns(),
      this.checkSendGrid(),
      this.checkSes(),
      this.checkOpenAI(),
      this.checkSightengine(),
      this.checkSentry(),
    ]);

    const services = checks.map((result) => {
      if (result.status === 'fulfilled') return this.mergeWithConfig(result.value);
      return this.mergeWithConfig({
        name: 'unknown',
        displayName: 'Unknown',
        category: 'monitoring' as const,
        status: 'offline' as const,
        error: result.reason?.message || 'Check failed',
      });
    });

    const response: PaidServicesResponse = {
      services,
      checkedAt: new Date().toISOString(),
    };

    this.cache = { data: response, expiresAt: Date.now() + this.CACHE_TTL_MS };
    return response;
  }

  private mergeWithConfig(
    healthResult: {
      name: string;
      displayName: string;
      category: 'payment' | 'sms' | 'email' | 'moderation' | 'monitoring';
      status: 'online' | 'offline' | 'not_configured';
      responseTimeMs?: number;
      error?: string;
      quota?: ServiceQuota;
      details?: Record<string, string | number>;
    },
  ): ServiceStatus {
    const config = SERVICE_CONFIGS[healthResult.name];
    const defaults = {
      website: '',
      dashboardUrl: '',
      description: '',
      plan: '',
      monthlyCost: '',
      billingCycle: '',
      pricingTier: 'paid' as const,
      isActiveProvider: true,
    };

    let isActiveProvider = true;
    if (config?.providerEnvKey && config?.providerEnvValue) {
      isActiveProvider = process.env[config.providerEnvKey] === config.providerEnvValue;
    }

    return { ...defaults, ...config, ...healthResult, isActiveProvider };
  }

  private withTimeout<T>(promise: Promise<T>): Promise<T> {
    return Promise.race([
      promise,
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error('Health check timed out')),
          this.CHECK_TIMEOUT_MS,
        ),
      ),
    ]);
  }

  private async checkKapitalBank(): Promise<{
    name: string;
    displayName: string;
    category: 'payment';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
  }> {
    const base = {
      name: 'kapitalbank',
      displayName: 'Kapital Bank',
      category: 'payment' as const,
      status: 'not_configured' as const,
    };

    const provider = process.env.PAYMENT_PROVIDER;
    const baseUrl = process.env.KAPITALBANK_BASE_URL;
    const username = process.env.KAPITALBANK_USERNAME;
    const password = process.env.KAPITALBANK_PASSWORD;

    if (provider !== 'kapitalbank' || !baseUrl || !username || !password) {
      return base;
    }

    const start = Date.now();
    try {
      await this.withTimeout(fetch(baseUrl));
      return {
        ...base,
        status: 'online',
        responseTimeMs: Date.now() - start,
      };
    } catch (error: any) {
      if (error?.cause?.code !== 'ECONNREFUSED' && error?.message !== 'Health check timed out') {
        return {
          ...base,
          status: 'online',
          responseTimeMs: Date.now() - start,
        };
      }
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkTwilio(): Promise<{
    name: string;
    displayName: string;
    category: 'sms';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
    quota?: ServiceQuota;
    details?: Record<string, string | number>;
  }> {
    const base = {
      name: 'twilio',
      displayName: 'Twilio',
      category: 'sms' as const,
      status: 'not_configured' as const,
    };

    const provider = process.env.SMS_PROVIDER;
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (provider !== 'twilio' || !accountSid || !authToken) {
      return base;
    }

    const start = Date.now();
    try {
      const twilio = await import('twilio').catch(() => null);
      if (!twilio) {
        return { ...base, status: 'not_configured', error: 'twilio package not installed' };
      }

      const client = twilio.default(accountSid, authToken);
      const account = await this.withTimeout(
        client.api.accounts(accountSid).fetch(),
      ) as any;

      const details: Record<string, string | number> = {};
      if (account.status) details.accountStatus = account.status;

      let quota: ServiceQuota | undefined;
      try {
        const balance = await this.withTimeout(
          client.api.accounts(accountSid).balance.fetch(),
        ) as any;
        if (balance.balance) {
          quota = {
            used: 0,
            limit: parseFloat(balance.balance),
            unit: balance.currency || 'USD',
            period: 'balance',
          };
          details.balance = `${balance.balance} ${balance.currency || 'USD'}`;
        }
      } catch {
        // Balance fetch is optional
      }

      return {
        ...base,
        status: 'online',
        responseTimeMs: Date.now() - start,
        details,
        ...(quota ? { quota } : {}),
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkSns(): Promise<{
    name: string;
    displayName: string;
    category: 'sms';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
  }> {
    const base = {
      name: 'sns',
      displayName: 'AWS SNS',
      category: 'sms' as const,
      status: 'not_configured' as const,
    };

    if (process.env.SMS_PROVIDER !== 'sns') {
      return base;
    }

    const start = Date.now();
    try {
      const aws = await import('aws-sdk').catch(() => null);
      if (!aws) {
        return { ...base, status: 'not_configured', error: 'aws-sdk package not installed' };
      }

      const sns = new aws.SNS();
      await this.withTimeout(
        sns.getSMSAttributes({ attributes: [] }).promise(),
      );

      return {
        ...base,
        status: 'online',
        responseTimeMs: Date.now() - start,
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkSendGrid(): Promise<{
    name: string;
    displayName: string;
    category: 'email';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
    details?: Record<string, string | number>;
  }> {
    const base = {
      name: 'sendgrid',
      displayName: 'SendGrid',
      category: 'email' as const,
      status: 'not_configured' as const,
    };

    const provider = process.env.EMAIL_PROVIDER;
    const apiKey = process.env.SENDGRID_API_KEY;

    if (provider !== 'sendgrid' || !apiKey) {
      return base;
    }

    const start = Date.now();
    try {
      const response = await this.withTimeout(
        fetch('https://api.sendgrid.com/v3/user/account', {
          headers: { Authorization: `Bearer ${apiKey}` },
        }),
      );

      if (response.ok) {
        const data = await response.json();
        const details: Record<string, string | number> = {};
        if (data.type) details.accountType = data.type;
        if (data.reputation !== undefined) details.reputation = data.reputation;

        return {
          ...base,
          status: 'online',
          responseTimeMs: Date.now() - start,
          details,
        };
      }

      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: `HTTP ${response.status}`,
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkSes(): Promise<{
    name: string;
    displayName: string;
    category: 'email';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
    quota?: ServiceQuota;
    details?: Record<string, string | number>;
  }> {
    const base = {
      name: 'ses',
      displayName: 'AWS SES',
      category: 'email' as const,
      status: 'not_configured' as const,
    };

    if (process.env.EMAIL_PROVIDER !== 'ses') {
      return base;
    }

    const start = Date.now();
    try {
      const aws = await import('aws-sdk').catch(() => null);
      if (!aws) {
        return { ...base, status: 'not_configured', error: 'aws-sdk package not installed' };
      }

      const ses = new aws.SES();
      const quotaData = await this.withTimeout(
        ses.getSendQuota().promise(),
      ) as any;

      const quota: ServiceQuota = {
        used: quotaData.SentLast24Hours || 0,
        limit: quotaData.Max24HourSend || 0,
        unit: 'emails',
        period: '24h',
      };

      return {
        ...base,
        status: 'online',
        responseTimeMs: Date.now() - start,
        quota,
        details: {
          maxSendRate: quotaData.MaxSendRate ?? 0,
        },
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkOpenAI(): Promise<{
    name: string;
    displayName: string;
    category: 'moderation';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
  }> {
    const base = {
      name: 'openai',
      displayName: 'OpenAI',
      category: 'moderation' as const,
      status: 'not_configured' as const,
    };

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return base;
    }

    const start = Date.now();
    try {
      const response = await this.withTimeout(
        fetch('https://api.openai.com/v1/moderations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ input: 'test' }),
        }),
      );

      if (response.ok) {
        return {
          ...base,
          status: 'online',
          responseTimeMs: Date.now() - start,
        };
      }

      if (response.status === 401) {
        return {
          ...base,
          status: 'offline',
          responseTimeMs: Date.now() - start,
          error: 'Invalid API key',
        };
      }

      return {
        ...base,
        status: 'online',
        responseTimeMs: Date.now() - start,
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkSightengine(): Promise<{
    name: string;
    displayName: string;
    category: 'moderation';
    status: 'online' | 'offline' | 'not_configured';
    responseTimeMs?: number;
    error?: string;
  }> {
    const base = {
      name: 'sightengine',
      displayName: 'Sightengine',
      category: 'moderation' as const,
      status: 'not_configured' as const,
    };

    const apiUser = process.env.SIGHTENGINE_USER;
    const apiSecret = process.env.SIGHTENGINE_SECRET;

    if (!apiUser || !apiSecret) {
      return base;
    }

    const start = Date.now();
    try {
      const response = await this.withTimeout(
        fetch(
          `https://api.sightengine.com/1.0/check.json?models=nudity-2.1&api_user=${apiUser}&api_secret=${apiSecret}`,
        ),
      );

      const data = await response.json().catch(() => ({})) as any;

      if (response.status === 401 || response.status === 403) {
        return {
          ...base,
          status: 'offline',
          responseTimeMs: Date.now() - start,
          error: data.error?.message || 'Invalid credentials',
        };
      }

      return {
        ...base,
        status: 'online',
        responseTimeMs: Date.now() - start,
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        responseTimeMs: Date.now() - start,
        error: error.message || 'Connection failed',
      };
    }
  }

  private async checkSentry(): Promise<{
    name: string;
    displayName: string;
    category: 'monitoring';
    status: 'online' | 'offline' | 'not_configured';
    error?: string;
  }> {
    const base = {
      name: 'sentry',
      displayName: 'Sentry',
      category: 'monitoring' as const,
      status: 'not_configured' as const,
    };

    const dsn = process.env.SENTRY_DSN;
    if (!dsn) {
      return base;
    }

    try {
      const Sentry = await import('@sentry/node').catch(() => null);
      if (!Sentry) {
        return { ...base, status: 'not_configured', error: '@sentry/node package not installed' };
      }

      const client = Sentry.getClient?.();
      if (client) {
        return { ...base, status: 'online' };
      }

      return {
        ...base,
        status: 'offline',
        error: 'Sentry client not initialized',
      };
    } catch (error: any) {
      return {
        ...base,
        status: 'offline',
        error: error.message || 'Check failed',
      };
    }
  }
}
