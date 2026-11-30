const FREE_OR_DISPOSABLE_DOMAINS = new Set([
  'gmail.com', 'googlemail.com',
  'yahoo.com', 'ymail.com', 'rocketmail.com', 'yahoo.co.in', 'yahoo.co.uk',
  'yahoo.ca', 'yahoo.com.au', 'yahoo.fr', 'yahoo.de', 'yahoo.es', 'yahoo.it',
  'hotmail.com', 'hotmail.co.uk', 'hotmail.fr', 'hotmail.es', 'hotmail.it',
  'outlook.com', 'outlook.in', 'live.com', 'live.co.uk', 'live.fr', 'msn.com',
  'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'aim.com',
  'zoho.com', 'zohomail.com',
  'protonmail.com', 'proton.me', 'pm.me', 'tutanota.com', 'tuta.io', 'tuta.com',
  'mail.com', 'email.com', 'usa.com', 'post.com',
  'gmx.com', 'gmx.net', 'gmx.de',
  'yandex.com', 'yandex.ru', 'ya.ru',
  'rediffmail.com', 'rediff.com',
  'inbox.com', 'fastmail.com', 'fastmail.fm',
  'mail.ru', 'bk.ru', 'inbox.ru', 'list.ru', 'lycos.com',
  'mailinator.com', '10minutemail.com', 'tempmail.com', 'guerrillamail.com',
  'throwawaymail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com',
  'yopmail.com', 'trashmail.com', 'fakeinbox.com', 'maildrop.cc', 'temp-mail.org',
  'test.com', 'example.com', 'fake.com', 'invalid.com', 'example.org', 'example.net'
]);

const TYPO_DOMAINS = {
  'gmal.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gmaill.com': 'gmail.com',
  'gnail.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com',
  'hotmal.com': 'hotmail.com', 'hotnail.com': 'hotmail.com', 'outlok.com': 'outlook.com'
};

export const validateCompanyEmail = (email) => {
  const trimmed = String(email || '').trim().toLowerCase();
  if (!trimmed) return { valid: false, error: 'Email address is required.' };

  const strictEmailRe = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
  if (!strictEmailRe.test(trimmed) || trimmed.includes('..')) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  const domain = trimmed.split('@')[1] || '';
  const tld = domain.split('.').pop() || '';
  if (tld.length < 2 || /^\d+$/.test(tld)) {
    return { valid: false, error: 'Please enter a valid company email domain.' };
  }

  if (TYPO_DOMAINS[domain] || FREE_OR_DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: `Please enter a valid company/work email address (e.g. name@company.com). Personal email providers like ${domain} are not allowed.`
    };
  }

  return { valid: true, domain };
};
