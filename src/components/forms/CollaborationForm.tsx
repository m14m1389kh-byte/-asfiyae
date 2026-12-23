import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Info, Send } from 'lucide-react';
import { getPublishedCapabilities, site } from '../../utils/data';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'unconfigured'; message: string };

interface Fields {
  name: string;
  contact: string;
  interest: string;
  message: string;
  portfolioUrl: string;
  company: string; // honeypot
}

const INITIAL: Fields = {
  name: '',
  contact: '',
  interest: '',
  message: '',
  portfolioUrl: '',
  company: '',
};

function validate(fields: Fields): Partial<Record<keyof Fields, string>> {
  const errors: Partial<Record<keyof Fields, string>> = {};
  if (!fields.name.trim()) errors.name = 'لطفاً نام خود را وارد کنید.';
  if (!fields.contact.trim()) {
    errors.contact = 'لطفاً یک راه ارتباطی (ایمیل، تلفن یا آیدی) وارد کنید.';
  } else if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.contact.trim()) &&
    !/^[\d+\-\s()]{7,}$/.test(fields.contact.trim()) &&
    !/^@?[a-zA-Z0-9_]{3,}$/.test(fields.contact.trim())
  ) {
    errors.contact =
      'راه ارتباطی معتبر نیست؛ ایمیل، شماره تلفن یا آیدی (مثل @username) وارد کنید.';
  }
  if (!fields.interest.trim()) errors.interest = 'لطفاً حوزه علاقه‌مندی را انتخاب کنید.';
  if (!fields.message.trim()) {
    errors.message = 'لطفاً توضیح کوتاهی بنویسید.';
  } else if (fields.message.trim().length < 10) {
    errors.message = 'توضیح باید دست‌کم ۱۰ نویسه باشد.';
  }
  if (fields.portfolioUrl.trim()) {
    try {
      const u = new URL(fields.portfolioUrl.trim());
      if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
    } catch {
      errors.portfolioUrl = 'لینک نمونه‌کار باید شامل http:// یا https:// باشد.';
    }
  }
  return errors;
}

/**
 * فرم درخواست همکاری — بدون بک‌اند:
 * - mode=none      : ارسال غیرفعال است و وضعیت «پیکربندی‌نشده» شفاف نمایش داده می‌شود.
 * - mode=endpoint  : POST به سرویس فرم خارجی (مثل Formspree) با پیام موفق/خطای واقعی.
 * - mode=mailto    : آماده‌سازی ایمیل در برنامه کاربر؛ هرگز موفقیت جعلی نشان داده نمی‌شود.
 * داده‌های شخصی هرگز در URL قرار نمی‌گیرند.
 */
export function CollaborationForm() {
  const formConfig = site.contact.formConfig;
  const [fields, setFields] = useState<Fields>(INITIAL);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const interests = useMemo(() => getPublishedCapabilities(), []);

  const set = (key: keyof Fields, value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    if (touched[key]) {
      const next = validate({ ...fields, [key]: value });
      setErrors((e) => ({ ...e, [key]: next[key] }));
    }
  };

  const blur = (key: keyof Fields) => {
    setTouched((t) => ({ ...t, [key]: true }));
    const next = validate(fields);
    setErrors((e) => ({ ...e, [key]: next[key] }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (fields.company) return; // honeypot — ربات است

    const validation = validate(fields);
    setErrors(validation);
    setTouched({
      name: true,
      contact: true,
      interest: true,
      message: true,
      portfolioUrl: true,
    });
    if (Object.values(validation).some(Boolean)) {
      setStatus({
        kind: 'error',
        message: 'برخی فیلدها نیاز به اصلاح دارند؛ لطفاً پیام‌های کنار فرم را بررسی کنید.',
      });
      return;
    }

    // ── حالت پیکربندی‌نشده: هیچ موفقیت جعلی نمایش داده نمی‌شود ──
    if (formConfig.mode === 'none' || !formConfig.endpoint && !formConfig.mailto) {
      setStatus({
        kind: 'unconfigured',
        message:
          'ارسال این فرم هنوز پیکربندی نشده است. برای فعال‌سازی، مدیر باید مقصد واقعی (سرویس فرم خارجی یا ایمیل) را در فایل site.json مشخص کند؛ تا آن زمان امکان ارسال واقعی وجود ندارد و پیامی ثبت نمی‌شود.',
      });
      return;
    }

    const payload = {
      name: fields.name.trim(),
      contact: fields.contact.trim(),
      interest: fields.interest.trim(),
      message: fields.message.trim(),
      portfolioUrl: fields.portfolioUrl.trim() || undefined,
    };

    // ── حالت mailto: آماده‌سازی ایمیل در برنامه کاربر ──
    if (formConfig.mode === 'mailto' && formConfig.mailto) {
      const body = [
        `نام: ${payload.name}`,
        `راه ارتباطی: ${payload.contact}`,
        `حوزه علاقه‌مندی: ${payload.interest}`,
        '',
        'توضیح:',
        payload.message,
        payload.portfolioUrl ? `\nلینک نمونه‌کار: ${payload.portfolioUrl}` : '',
      ].join('\n');
      const href = `mailto:${formConfig.mailto}?subject=${encodeURIComponent(
        `درخواست همکاری — ${payload.name}`,
      )}&body=${encodeURIComponent(body)}`;
      window.location.href = href;
      setStatus({
        kind: 'success',
        message:
          'پیش‌نویس ایمیل در برنامه ایمیل شما باز شد؛ برای ارسال نهایی باید آن را در برنامه ایمیل تأیید و ارسال کنید.',
      });
      return;
    }

    // ── حالت endpoint: ارسال واقعی به سرویس فرم ──
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch(formConfig.endpoint!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setFields(INITIAL);
        setTouched({});
        setStatus({
          kind: 'success',
          message: 'درخواست شما با موفقیت ارسال شد؛ به‌زودی با شما تماس می‌گیریم.',
        });
      } else {
        setStatus({
          kind: 'error',
          message:
            'ارسال انجام نشد؛ سرویس درخواست را نپذیرفت. لطفاً بعداً دوباره تلاش کنید یا از راه دیگری تماس بگیرید.',
        });
      }
    } catch {
      setStatus({
        kind: 'error',
        message:
          'خطا در برقراری ارتباط با سرویس ارسال؛ اتصال اینترنت خود را بررسی کنید.',
      });
    }
  };

  const unconfigured = formConfig.mode === 'none';

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {unconfigured && (
        <div className="form-status form-status--info" role="status">
          <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
          <span>
            <strong>وضعیت: پیکربندی‌نشده.</strong> این فرم فعلاً به مقصد واقعی وصل
            نیست و درخواستی ثبت نمی‌کند. پس از تعیین سرویس فرم یا ایمیل توسط مدیر،
            ارسال فعال می‌شود.
          </span>
        </div>
      )}

      <div className="form-row">
        <div className="field">
          <label className="field__label" htmlFor="collab-name">
            نام<span className="field__required">*</span>
          </label>
          <input
            id="collab-name"
            className="input"
            type="text"
            autoComplete="name"
            value={fields.name}
            onChange={(e) => set('name', e.target.value)}
            onBlur={() => blur('name')}
            aria-invalid={touched.name && errors.name ? 'true' : undefined}
            aria-describedby={errors.name ? 'collab-name-err' : undefined}
            placeholder="نام و نام خانوادگی"
          />
          {touched.name && errors.name && (
            <span className="field__error" id="collab-name-err">
              {errors.name}
            </span>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="collab-contact">
            راه ارتباطی<span className="field__required">*</span>
          </label>
          <input
            id="collab-contact"
            className="input"
            type="text"
            autoComplete="email"
            value={fields.contact}
            onChange={(e) => set('contact', e.target.value)}
            onBlur={() => blur('contact')}
            aria-invalid={touched.contact && errors.contact ? 'true' : undefined}
            aria-describedby={errors.contact ? 'collab-contact-err' : 'collab-contact-hint'}
            placeholder="ایمیل، شماره تلفن یا آیدی"
          />
          <span className="field__hint" id="collab-contact-hint">
            فقط برای پاسخ به درخواست شما استفاده می‌شود.
          </span>
          {touched.contact && errors.contact && (
            <span className="field__error" id="collab-contact-err">
              {errors.contact}
            </span>
          )}
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="collab-interest">
          حوزه علاقه‌مندی<span className="field__required">*</span>
        </label>
        <select
          id="collab-interest"
          className="select"
          value={fields.interest}
          onChange={(e) => set('interest', e.target.value)}
          onBlur={() => blur('interest')}
          aria-invalid={touched.interest && errors.interest ? 'true' : undefined}
          aria-describedby={errors.interest ? 'collab-interest-err' : undefined}
        >
          <option value="">انتخاب کنید…</option>
          {interests.map((c) => (
            <option key={c.id} value={c.title}>
              {c.title}
            </option>
          ))}
          <option value="سایر">سایر</option>
        </select>
        {touched.interest && errors.interest && (
          <span className="field__error" id="collab-interest-err">
            {errors.interest}
          </span>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="collab-message">
          توضیح کوتاه<span className="field__required">*</span>
        </label>
        <textarea
          id="collab-message"
          className="textarea"
          value={fields.message}
          onChange={(e) => set('message', e.target.value)}
          onBlur={() => blur('message')}
          aria-invalid={touched.message && errors.message ? 'true' : undefined}
          aria-describedby={errors.message ? 'collab-message-err' : undefined}
          placeholder="در چند جمله درباره پروژه یا همکاری مورد نظر بنویسید…"
        />
        {touched.message && errors.message && (
          <span className="field__error" id="collab-message-err">
            {errors.message}
          </span>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="collab-portfolio">
          لینک نمونه‌کار <span className="field__hint">(اختیاری)</span>
        </label>
        <input
          id="collab-portfolio"
          className="input"
          type="url"
          dir="ltr"
          value={fields.portfolioUrl}
          onChange={(e) => set('portfolioUrl', e.target.value)}
          onBlur={() => blur('portfolioUrl')}
          aria-invalid={
            touched.portfolioUrl && errors.portfolioUrl ? 'true' : undefined
          }
          aria-describedby={
            errors.portfolioUrl ? 'collab-portfolio-err' : undefined
          }
          placeholder="https://"
        />
        {touched.portfolioUrl && errors.portfolioUrl && (
          <span className="field__error" id="collab-portfolio-err">
            {errors.portfolioUrl}
          </span>
        )}
      </div>

      {/* honeypot */}
      <div className="field-honeypot" aria-hidden="true">
        <label htmlFor="collab-company">شرکت</label>
        <input
          id="collab-company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={fields.company}
          onChange={(e) => set('company', e.target.value)}
        />
      </div>

      <div aria-live="polite">
        {status.kind === 'success' && (
          <div className="form-status form-status--success">
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
            <span>{status.message}</span>
          </div>
        )}
        {status.kind === 'error' && (
          <div className="form-status form-status--error">
            <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
            <span>{status.message}</span>
          </div>
        )}
        {status.kind === 'unconfigured' && (
          <div className="form-status form-status--info">
            <Info size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
            <span>{status.message}</span>
          </div>
        )}
      </div>

      <div>
        <button
          type="submit"
          className="btn btn--primary btn--block"
          disabled={status.kind === 'sending'}
        >
          {status.kind === 'sending' ? (
            'در حال ارسال…'
          ) : (
            <>
              <Send size={17} aria-hidden="true" />
              {unconfigured ? 'بررسی و ثبت درخواست' : 'ارسال درخواست'}
            </>
          )}
        </button>
        <p className="form-note" style={{ marginBlockStart: 12 }}>
          {unconfigured
            ? 'تا زمان پیکربندی مقصد ارسال، با زدن این دکمه فقط وضعیت «پیکربندی‌نشده» نمایش داده می‌شود؛ هیچ داده‌ای ارسال یا ذخیره نمی‌شود.'
            : 'اطلاعات شما فقط برای پاسخ به همین درخواست استفاده می‌شود و در آدرس صفحه قرار نمی‌گیرد.'}
        </p>
      </div>
    </form>
  );
}
