/**
 * Translate permission keys to human-readable text
 * Permission keys are in format: resource.action (e.g., "agencies.read")
 */

/**
 * Convert snake_case or kebab-case to PascalCase for translation keys
 * e.g., "admin_users" -> "AdminUsers", "newsletter_subscribers" -> "NewsletterSubscribers"
 */
function toPascalCase(str: string): string {
  return str
    .split(/[_-]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

/**
 * Get translation value from translations object directly
 */
function getTranslationValue(translations: any, key: string): string | null {
  if (!translations) return null;
  
  const keyParts = key.split('.');
  let value: any = translations;
  
  for (const part of keyParts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part];
    } else {
      return null;
    }
  }
  
  return typeof value === 'string' ? value : null;
}

/**
 * Translate a permission key to human-readable text
 * @param permissionKey - The permission key (e.g., "agencies.read")
 * @param t - Translation function from useI18n
 * @param translations - Translations object from useI18n (optional, used to verify translation exists)
 * @returns Translated permission text (e.g., "Agentliklər - Oxumaq")
 */
export function translatePermission(
  permissionKey: string,
  t: (key: string, params?: Record<string, string | number>) => string,
  translations?: any
): string {
  const parts = permissionKey.split('.');
  if (parts.length !== 2) {
    // If format is unexpected, return as-is
    return permissionKey;
  }

  const [resourcePart, actionPart] = parts;

  // Translate resource
  // Convert resource name to PascalCase for translation key
  // e.g., "admin_users" -> "AdminUsers" -> "admin.permissionResourceAdminUsers"
  const resourcePascalCase = toPascalCase(resourcePart);
  const resourceKey = `admin.permissionResource${resourcePascalCase}`;
  
  // Get translation - use direct access if translations object is available
  // This ensures we get the translation from current language, not fallback to English
  let resourceTranslated: string;
  if (translations) {
    const directTranslation = getTranslationValue(translations, resourceKey);
    if (directTranslation) {
      // Found translation in current language
      resourceTranslated = directTranslation;
    } else {
      // Not found in current language, use t() which will fallback to English
      resourceTranslated = t(resourceKey);
      // If even that returns the key, format it nicely
      if (resourceTranslated === resourceKey) {
        resourceTranslated = resourcePart.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      }
    }
  } else {
    // No translations object available, use t() function directly
    resourceTranslated = t(resourceKey);
    // If translation function returned the key itself, use formatted fallback
    if (resourceTranslated === resourceKey) {
      resourceTranslated = resourcePart.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  }

  // Translate action
  const actionCapitalized = actionPart.charAt(0).toUpperCase() + actionPart.slice(1);
  const actionKey = `admin.permissionAction${actionCapitalized}`;
  
  let actionTranslated: string;
  if (translations) {
    const directTranslation = getTranslationValue(translations, actionKey);
    if (directTranslation) {
      // Found translation in current language
      actionTranslated = directTranslation;
    } else {
      // Not found in current language, use t() which will fallback to English
      actionTranslated = t(actionKey);
      // If even that returns the key, use capitalized version
      if (actionTranslated === actionKey) {
        actionTranslated = actionCapitalized;
      }
    }
  } else {
    // No translations object available, use t() function directly
    actionTranslated = t(actionKey);
    // If translation function returned the key itself, use formatted fallback
    if (actionTranslated === actionKey) {
      actionTranslated = actionCapitalized;
    }
  }

  // Return only action name (module is already shown as a group header)
  return actionTranslated;
}

/**
 * Translate a permission description
 * @param permissionKey - The permission key (e.g., "cms.delete")
 * @param t - Translation function from useI18n
 * @param translations - Translations object from useI18n (optional)
 * @returns Translated description (e.g., "CMS üçün icazə")
 */
export function translatePermissionDescription(
  permissionKey: string,
  t: (key: string, params?: Record<string, string | number>) => string,
  translations?: any
): string {
  const parts = permissionKey.split('.');
  if (parts.length !== 2) {
    const translated = t('admin.permissionFor', { resource: permissionKey });
    return translated !== `admin.permissionFor` ? translated : `Permission for ${permissionKey}`;
  }

  const [resourcePart] = parts;

  // Translate resource
  const resourcePascalCase = toPascalCase(resourcePart);
  const resourceKey = `admin.permissionResource${resourcePascalCase}`;
  
  let resourceTranslated: string;
  if (translations) {
    const directTranslation = getTranslationValue(translations, resourceKey);
    if (directTranslation) {
      resourceTranslated = directTranslation;
    } else {
      resourceTranslated = t(resourceKey);
      if (resourceTranslated === resourceKey) {
        resourceTranslated = resourcePart.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      }
    }
  } else {
    resourceTranslated = t(resourceKey);
    if (resourceTranslated === resourceKey) {
      resourceTranslated = resourcePart.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  }

  // Return translated description
  const translated = t('admin.permissionFor', { resource: resourceTranslated });
  return translated !== 'admin.permissionFor' ? translated : `${resourceTranslated} üçün icazə`;
}
