export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));

/**
 * Estimates monthly pay in INR from a job's pay rate and weekly hours string.
 */
export function calculateMonthlyPay(payValue, hoursValue) {
  const payText = String(payValue || '').trim();
  const rateMatch = payText.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  const rate = rateMatch ? Number(rateMatch[0]) : 0;

  if (!rate) {
    return {
      estimated: 0,
      display: 'Not specified',
      breakdown: hoursValue || 'Schedule flexible',
    };
  }

  if (/month|\/mo\b|\bpm\b/i.test(payText)) {
    return {
      estimated: rate,
      display: `${formatINR(rate)} / month`,
      breakdown: hoursValue ? `Fixed monthly · ${hoursValue}` : 'Fixed monthly pay',
    };
  }

  const hoursText = String(hoursValue || '');
  const hourNums = (hoursText.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const hourlyPrefix = `${formatINR(rate)}/hr`;

  if (hourNums.length >= 2) {
    const minMonthly = Math.round(rate * hourNums[0] * 4);
    const maxMonthly = Math.round(rate * hourNums[1] * 4);
    const estimated = Math.round((minMonthly + maxMonthly) / 2);
    return {
      estimated,
      display: `${formatINR(minMonthly)} – ${formatINR(maxMonthly)} / mo`,
      breakdown: `${hourlyPrefix} · ${hoursText}/wk`,
    };
  }

  if (hourNums.length === 1) {
    const weeklyHours = hourNums[0];
    const monthly = Math.round(rate * weeklyHours * 4);
    const hasPlus = hoursText.includes('+');
    return {
      estimated: monthly,
      display: `${formatINR(monthly)}${hasPlus ? '+' : ''} / mo`,
      breakdown: `${hourlyPrefix} · ${hoursText}/wk`,
    };
  }

  const defaultMonthly = Math.round(rate * 10 * 4);
  return {
    estimated: defaultMonthly,
    display: `${formatINR(defaultMonthly)} / mo`,
    breakdown: `${hourlyPrefix} · Est. 10 hrs/wk`,
  };
}

