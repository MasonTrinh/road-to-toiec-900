'use client';

// Sổ từ vựng xuyên buổi: xem lại từ có sao / từ cần ôn / cả một Phase, và chơi game trên đúng
// những từ đó. Dữ liệu lấy ở useVocabularyBook.

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { VocabularyGames } from '@/features/game/GameScreen';
import { Button } from '@/shared/ui/atoms/Button';
import { Input } from '@/shared/ui/atoms/Input';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { Pagination } from '@/shared/ui/molecules/Pagination';
import { usePageSize } from '@/shared/ui/hooks/usePageSize';
import { filterVocabulary, isKnown } from './filters';
import { REVIEW, STARRED, useVocabularyBook } from './useVocabularyBook';
import { VocabRow } from './VocabRow';

export function VocabularyBookScreen() {
  const t = useTranslation();
  const [source, setSource] = useState(STARRED);
  const [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = usePageSize(6, 3);
  const { ready, error, words, phases, progress, setStar, setVocab } = useVocabularyBook(source);
  useEffect(() => setPage(0), [query, source]);

  const rows = useMemo(
    () => filterVocabulary(words, { vocabState: progress.vocab, starState: progress.star, query, filter: 'all' }),
    [words, progress, query],
  );
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / pageSize) - 1));
  const sources = [[STARRED, t('★ Starred')], [REVIEW, t('To review')], ...phases.map((p) => [p, t('Phase {0}', [p])])];
  const day = useMemo(() => ({ title: t('Vocabulary'), vocabulary: words }), [words, t]);

  if (playing && ready) {
    return (
      <VocabularyGames
        day={day}
        ready
        progress={progress}
        setVocab={setVocab}
        setStar={setStar}
        subtitle={t('Listen, spell, and match the words from all your lessons.')}
        onExit={() => setPlaying(false)}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={t('All lessons')}
        title={t('Vocabulary')}
        subtitle={t('Review starred words, or play games across every lesson.')}
      >
        <div className="row" style={{ marginTop: 'var(--space-4)' }}>
          <Button variant="primary" disabled={!ready || words.length < 1} onClick={() => setPlaying(true)}>
            {t('Play games')} {ready && words.length ? `(${words.length})` : ''}
          </Button>
        </div>
      </PageHeader>

      <div className="row vocab-toolbar" style={{ marginBottom: 'var(--space-4)' }}>
        <Input
          type="search"
          placeholder={t('Search words, meanings, or IPA…')}
          value={query}
          aria-label={t('Search words, meanings, or IPA…')}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, minWidth: 200 }}
        />
        {sources.map(([id, label]) => (
          <Button key={id} size="sm" variant={source === id ? 'primary' : 'quiet'} aria-pressed={source === id} onClick={() => setSource(id)}>
            {label}
          </Button>
        ))}
      </div>

      {!ready && <LoadingBlock label={t('Loading words')}><div /></LoadingBlock>}
      {ready && error && <p className="section-lead" role="alert">{t('Could not load the words.')}</p>}

      {ready && !error && (
        <>
          <div className="table-wrap vocab-table">
            <table>
              <thead>
                <tr>
                  <th className="col-star"><span aria-label={t('Star')} title={t('Star')}>★</span></th>
                  <th>#</th>
                  <th>{t('Word')}</th>
                  <th>UK</th>
                  <th>US</th>
                  <th>{t('Meaning')}</th>
                  <th>{t('Status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((w) => {
                  const known = isKnown(progress.vocab, w.id);
                  const starred = Boolean(progress.star[w.id]);
                  return (
                    <VocabRow
                      key={w.id}
                      word={w}
                      known={known}
                      starred={starred}
                      onToggleKnown={() => setVocab(w.id, known ? 'unknown' : 'known')}
                      onToggleStar={() => setStar(w.id, !starred)}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
          {rows.length === 0 && (
            <p className="section-lead" style={{ marginTop: 'var(--space-4)' }}>
              {t(source === STARRED ? 'No starred words yet. Click ★ here or press S while studying flashcards.' : 'No matching words.')}
            </p>
          )}
          <Pagination page={currentPage} total={rows.length} pageSize={pageSize} onChange={setPage} />
        </>
      )}
    </>
  );
}
