import emailjs from '@emailjs/browser';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLACEHOLDER_VALUES = new Set([
  '',
  'your_emailjs_service_id',
  'your_emailjs_template_id',
  'your_emailjs_acceptance_template_id',
  'your_emailjs_public_key',
]);

const trackingByType = {
  rejection: { inFlight: new Set(), sent: new Set(), label: 'rejection' },
  acceptance: { inFlight: new Set(), sent: new Set(), label: 'acceptance' },
};

export const isValidEmailAddress = (email) =>
  EMAIL_REGEX.test(String(email || '').trim());

export function getEmailJsConfig(env = import.meta.env) {
  const serviceId = String(env?.VITE_EMAILJS_SERVICE_ID || '').trim();
  const templateId = String(env?.VITE_EMAILJS_TEMPLATE_ID || '').trim();
  const acceptanceTemplateId = String(env?.VITE_EMAILJS_ACCEPTANCE_TEMPLATE_ID || '').trim();
  const publicKey = String(env?.VITE_EMAILJS_PUBLIC_KEY || '').trim();
  const defaultReplyTo = String(env?.VITE_EMAILJS_REPLY_TO || '').trim();

  return { serviceId, templateId, acceptanceTemplateId, publicKey, defaultReplyTo };
}

export function isEmailJsConfigured(config = getEmailJsConfig()) {
  return (
    !PLACEHOLDER_VALUES.has(config.serviceId) &&
    !PLACEHOLDER_VALUES.has(config.templateId) &&
    !PLACEHOLDER_VALUES.has(config.publicKey)
  );
}

export function isAcceptanceEmailConfigured(config = getEmailJsConfig()) {
  return (
    !PLACEHOLDER_VALUES.has(config.serviceId) &&
    !PLACEHOLDER_VALUES.has(config.acceptanceTemplateId) &&
    !PLACEHOLDER_VALUES.has(config.publicKey)
  );
}

async function sendDecisionEmail(
  type,
  { applicationId, name, studentEmail, companyName, replyTo = '' },
  { config = getEmailJsConfig(), sender = emailjs.send } = {}
) {
  const tracker = trackingByType[type];
  const normalizedEmail = String(studentEmail || '').trim();
  const studentName = String(name || '').trim() || 'Applicant';
  const trimmedCompanyName = String(companyName || '').trim();
  const appKey = applicationId !== undefined && applicationId !== null ? String(applicationId) : '';
  const selectedTemplateId = type === 'acceptance' ? config?.acceptanceTemplateId : config?.templateId;

  if (!isValidEmailAddress(normalizedEmail)) {
    throw new Error(`Cannot send ${tracker.label} email: student email address is missing or invalid.`);
  }

  if (!trimmedCompanyName) {
    throw new Error(`Cannot send ${tracker.label} email: company name is missing for this job posting.`);
  }

  if (PLACEHOLDER_VALUES.has(String(config?.serviceId || '').trim()) || PLACEHOLDER_VALUES.has(String(config?.publicKey || '').trim())) {
    throw new Error(
      'EmailJS is not configured. Set VITE_EMAILJS_SERVICE_ID and VITE_EMAILJS_PUBLIC_KEY in .env.'
    );
  }

  if (PLACEHOLDER_VALUES.has(String(selectedTemplateId || '').trim())) {
    throw new Error(
      type === 'acceptance'
        ? 'Acceptance EmailJS template is not configured. Set VITE_EMAILJS_ACCEPTANCE_TEMPLATE_ID in .env.'
        : 'Rejection EmailJS template is not configured. Set VITE_EMAILJS_TEMPLATE_ID in .env.'
    );
  }

  if (appKey) {
    const article = type === 'acceptance' ? 'An' : 'A';
    if (tracker.sent.has(appKey)) {
      throw new Error(`${article} ${tracker.label} email has already been sent for this application.`);
    }
    if (tracker.inFlight.has(appKey)) {
      throw new Error(`${article} ${tracker.label} email is already being sent for this application.`);
    }
    tracker.inFlight.add(appKey);
  }

  const candidateReplyTo = String(replyTo || '').trim();
  const fallbackReplyTo = String(config?.defaultReplyTo || '').trim();
  const resolvedReplyTo = isValidEmailAddress(candidateReplyTo)
    ? candidateReplyTo
    : isValidEmailAddress(fallbackReplyTo)
      ? fallbackReplyTo
      : '';

  const templateParams = {
    name: studentName,
    student_email: normalizedEmail,
    company_name: trimmedCompanyName,
    ...(resolvedReplyTo ? { reply_to: resolvedReplyTo } : {}),
  };

  try {
    const response = await sender(
      config.serviceId,
      selectedTemplateId,
      templateParams,
      { publicKey: config.publicKey }
    );
    if (appKey) {
      tracker.sent.add(appKey);
    }
    return {
      status: response?.status || 200,
      text: response?.text || 'OK',
      recipient: normalizedEmail,
      companyName: trimmedCompanyName,
      replyTo: resolvedReplyTo,
      templateId: selectedTemplateId,
      params: templateParams,
    };
  } catch (error) {
    const detail = error?.text || error?.message || 'Unknown EmailJS error.';
    throw new Error(`Failed to send ${tracker.label} email: ${detail}`);
  } finally {
    if (appKey) {
      tracker.inFlight.delete(appKey);
    }
  }
}

/**
 * Sends an automated rejection email to a student's registered email address via EmailJS
 * with the hiring company's name displayed dynamically as "{{company_name}} via Kairos".
 */
export function sendRejectionEmail(payload, options) {
  return sendDecisionEmail('rejection', payload, options);
}

/**
 * Sends an automated acceptance email to a student's registered email address via EmailJS
 * using the separate Application Acceptance template and "{{company_name}} via Kairos".
 */
export function sendAcceptanceEmail(payload, options) {
  return sendDecisionEmail('acceptance', payload, options);
}

export function resetRejectionEmailTracking() {
  trackingByType.rejection.inFlight.clear();
  trackingByType.rejection.sent.clear();
  trackingByType.acceptance.inFlight.clear();
  trackingByType.acceptance.sent.clear();
}
