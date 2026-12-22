import React, { Suspense, lazy, useState } from 'react';
import { DataModal } from './components/DataModal';
import { FlashcardsModal } from './components/FlashcardsModal';
import { TopNav } from './components/TopNav';
import { useAppStore } from './store/useAppStore';
import { ErrorBookView } from './views/ErrorBookView';
import { ExamView } from './views/ExamView';
import { HomeView } from './views/HomeView';
import { TopicsView } from './views/TopicsView';

const BankView = lazy(() => import('./views/BankView'));
const FinalFocusView = lazy(() => import('./views/FinalFocusView'));

export const App: React.FC = () => {
  const store = useAppStore();
  const { state } = store;
  const [flashOpen, setFlashOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);

  const unresolvedErrors = state.errorLog.filter((e) => !e.resolved).length;
  const examActive = Boolean(state.activeExam && state.activeExam.submittedAt === null);

  return (
    <div className="app-shell">
      <TopNav
        activeTab={state.lastVisited.tab}
        onSelectTab={store.setTab}
        unresolvedErrors={unresolvedErrors}
        theme={state.theme}
        onToggleTheme={store.toggleTheme}
        onOpenFlashcards={() => setFlashOpen(true)}
        onOpenData={() => setDataOpen(true)}
        examActive={examActive}
      />

      <main className="notebook-page">
        {state.lastVisited.tab === 'hom-nay' && (
          <HomeView
            state={state}
            onSelectTrack={store.selectTrack}
            onCompleteWarmup={store.completeWarmup}
            onOpenTopic={store.openTopic}
            onStartExamTab={() => store.setTab('thi-thu')}
            onOpenBankTab={() => store.setTab('ngan-hang')}
            onOpenFocusTab={() => store.setTab('trong-tam')}
            onOpenErrorTab={() => store.setTab('so-loi')}
            onAddStudyMinutes={store.addStudyMinutes}
          />
        )}

        {state.lastVisited.tab === 'trong-tam' && (
          <Suspense
            fallback={
              <section className="card">
                <p className="muted">Đang mở mục Trọng tâm thi cuối kỳ...</p>
              </section>
            }
          >
            <FinalFocusView
              onOpenBankTab={() => store.setTab('ngan-hang')}
              onOpenTopic={store.openTopic}
            />
          </Suspense>
        )}

        {state.lastVisited.tab === 'ngan-hang' && (
          <Suspense
            fallback={
              <section className="card">
                <p className="muted">Đang mở Ngân hàng đề gốc...</p>
              </section>
            }
          >
            <BankView
              bankProgress={state.bankProgress}
              lastBankQuestionId={state.lastBankQuestionId}
              onRecordAttempt={store.recordBankAttempt}
              onToggleBookmark={store.toggleBankBookmark}
              onSetLastId={store.setLastBankQuestionId}
              onOpenTopic={store.openTopic}
            />
          </Suspense>
        )}

        {state.lastVisited.tab === 'chuyen-de' && (
          <TopicsView
            state={state}
            onSelectTopic={store.openTopic}
            onOpenFocusTab={() => store.setTab('trong-tam')}
            onToggleFocus={store.toggleFocusMode}
            onMarkDrillDone={store.markDrillCompleted}
            onPracticeAttempt={store.recordPracticeAttempt}
            onSetGuidedStep={store.setGuidedStep}
          />
        )}

        {state.lastVisited.tab === 'thi-thu' && (
          <ExamView
            state={state}
            onStartExam={store.startExam}
            onUpdateAnswer={store.updateExamAnswer}
            onToggleFlag={store.toggleExamFlag}
            onSetScoringMode={store.setPart2ScoringMode}
            onSetSelfScore={store.setPart4SelfScore}
            onSubmitExam={store.submitExam}
            onClearExam={store.clearActiveExam}
            onJumpToTopic={store.openTopic}
          />
        )}

        {state.lastVisited.tab === 'so-loi' && (
          <ErrorBookView
            state={state}
            onResolveError={store.resolveError}
            onUpdateErrorTag={store.updateErrorTag}
            onToggleSchedule480={store.toggleSchedule480}
            onToggleSchedule240={store.toggleSchedule240}
            onOpenTopic={store.openTopic}
            onPracticeAttempt={store.recordPracticeAttempt}
          />
        )}
      </main>

      <FlashcardsModal
        open={flashOpen}
        onClose={() => setFlashOpen(false)}
        knownMap={state.flashcardKnown}
        onSetKnown={store.setFlashcardKnown}
        initialTopic="all"
      />

      <DataModal
        open={dataOpen}
        onClose={() => setDataOpen(false)}
        onExportJson={store.exportStateJson}
        onImportJson={store.importStateJson}
        onResetAll={store.resetAllState}
      />
    </div>
  );
};

export default App;
