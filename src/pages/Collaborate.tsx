import { Handshake, Lightbulb, Users } from 'lucide-react';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { Reveal } from '../hooks/useReveal';
import { pages, site } from '../utils/data';
import { CollaborationForm } from '../components/forms/CollaborationForm';

const PATH_ICONS = [Handshake, Lightbulb, Users];

/** صفحه همکاری — مسیرهای همکاری + فرم درخواست با adapter قابل پیکربندی */
export function Collaborate() {
  const collab = pages.collaborate;
  useDocumentMeta({
    title: collab.title || site.sectionsTitles.collaborate,
    description: collab.intro,
    path: '/collaborate',
  });

  return (
    <div className="page">
      <div className="container">
        <header className="page-head">
          <span className="section-kicker page-head__kicker">همکاری</span>
          <h1>{collab.title}</h1>
          <p>{collab.intro}</p>
          {collab.isPlaceholder && (
            <p
              className="form-note"
              style={{ display: 'inline-block', marginBlockStart: 14 }}
            >
              متن مسیرهای همکاری پیش‌نمایش است و فقط با محتوای تأییدشده کارفرما
              نهایی می‌شود.
            </p>
          )}
        </header>

        <div className="collab-paths">
          {collab.paths.map((path, i) => {
            const Icon = PATH_ICONS[i % PATH_ICONS.length];
            return (
              <Reveal key={path.id} delay={i * 70}>
                <article className="capability-card">
                  <div className="capability-card__icon">
                    <Icon size={24} aria-hidden="true" />
                  </div>
                  <h3>{path.title}</h3>
                  <p>{path.text}</p>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="form-panel">
          <div className="form-panel__head">
            <h2>{collab.formTitle}</h2>
            {collab.formIntro && <p>{collab.formIntro}</p>}
          </div>
          <CollaborationForm />
        </div>
      </div>
    </div>
  );
}
