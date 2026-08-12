'use client';

import { useState, useEffect } from 'react';
import {
  X, Loader2, CheckCircle2, AlertCircle, FileText, HelpCircle,
  Star, Send, ChevronRight, MessageSquare,
} from 'lucide-react';
import {
  submitReviewAnswers,
  type DueReview,
  type ReviewAnswer,
} from '@/services/user-onboarding.service';

interface Props {
  open: boolean;
  review: DueReview | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReviewQuestionsModal({ open, review, onClose, onSuccess }: Props) {
  const [answers, setAnswers] = useState<Record<string, ReviewAnswer>>({});
  const [overallComment, setOverallComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (open && review) {
      // Initialize answers from existing data
      const initial: Record<string, ReviewAnswer> = {};
      review.questions.forEach(q => {
        if (q.existingAnswer) {
          initial[q.id] = {
            questionId: q.id,
            answerText: q.existingAnswer.answerText || undefined,
            selectedOptionId: q.existingAnswer.selectedOptionId || undefined,
          };
        }
      });
      setAnswers(initial);
      setOverallComment('');
      setCurrentStep(0);
      setError('');
    }
  }, [open, review]);

  if (!open || !review) return null;

  const questions = review.questions.sort((a, b) => a.sequenceNo - b.sequenceNo);
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentStep];
  const isLastStep = currentStep === totalQuestions;

  const handleAnswerChange = (questionId: string, value: Partial<ReviewAnswer>) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        questionId,
        ...value,
      },
    }));
    setError('');
  };

  const validateCurrentQuestion = (): boolean => {
    if (currentStep >= totalQuestions) return true;
    const q = currentQuestion;
    if (!q.isRequired) return true;
    
    const answer = answers[q.id];
    if (!answer) return false;
    
    if (q.answerType === 'TEXT' && !answer.answerText?.trim()) return false;
    if (['SINGLE_CHOICE', 'YES_NO', 'RATING'].includes(q.answerType) && !answer.selectedOptionId) return false;
    
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentQuestion()) {
      setError('Please answer this required question before continuing.');
      return;
    }
    setError('');
    setCurrentStep(prev => Math.min(prev + 1, totalQuestions));
  };

  const handlePrev = () => {
    setError('');
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    // Validate all required questions
    for (const q of questions) {
      if (q.isRequired) {
        const answer = answers[q.id];
        if (!answer) {
          setError(`Please answer the required question: "${q.question}"`);
          return;
        }
        if (q.answerType === 'TEXT' && !answer.answerText?.trim()) {
          setError(`Please answer the required question: "${q.question}"`);
          return;
        }
        if (['SINGLE_CHOICE', 'YES_NO', 'RATING'].includes(q.answerType) && !answer.selectedOptionId) {
          setError(`Please answer the required question: "${q.question}"`);
          return;
        }
      }
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        answers: Object.values(answers),
        overallComment: overallComment.trim() || undefined,
      };
      await submitReviewAnswers(review.id, payload);
      onSuccess();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestionInput = (question: typeof currentQuestion) => {
    const answer = answers[question.id];

    switch (question.answerType) {
      case 'TEXT':
        return (
          <textarea
            value={answer?.answerText || ''}
            onChange={e => handleAnswerChange(question.id, { answerText: e.target.value })}
            placeholder="Type your answer here..."
            rows={4}
            className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm font-medium text-black outline-none focus:border-blue-400 resize-none"
          />
        );

      case 'SINGLE_CHOICE':
        return (
          <div className="space-y-2">
            {question.options.map(option => (
              <label
                key={option.id}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  answer?.selectedOptionId === option.id
                    ? 'border-blue-400 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option.id}
                  checked={answer?.selectedOptionId === option.id}
                  onChange={() => handleAnswerChange(question.id, { selectedOptionId: option.id })}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm text-slate-700">{option.label}</span>
              </label>
            ))}
          </div>
        );

      case 'YES_NO':
        const yesNoOptions = question.options.length > 0
          ? question.options
          : [
              { id: 'yes', value: 'yes', label: 'Yes', displayOrder: 1 },
              { id: 'no', value: 'no', label: 'No', displayOrder: 2 },
            ];
        return (
          <div className="flex gap-3">
            {yesNoOptions.map(option => (
              <button
                key={option.id}
                type="button"
                onClick={() => handleAnswerChange(question.id, { selectedOptionId: option.id })}
                className={`flex-1 py-3 px-6 rounded-lg text-sm font-bold border transition-all ${
                  answer?.selectedOptionId === option.id
                    ? option.value === 'yes'
                      ? 'bg-green-500 text-white border-green-500'
                      : 'bg-red-500 text-white border-red-500'
                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        );

      case 'RATING':
        const maxRating = question.options.length > 0 ? question.options.length : 5;
        const ratingOptions = question.options.length > 0
          ? question.options
          : Array.from({ length: 5 }, (_, i) => ({
              id: String(i + 1),
              value: String(i + 1),
              label: String(i + 1),
              displayOrder: i + 1,
            }));
        return (
          <div className="flex items-center gap-2">
            {ratingOptions.map((option, index) => (
              <button
                key={option.id}
                type="button"
                onClick={() => handleAnswerChange(question.id, { selectedOptionId: option.id })}
                className={`w-12 h-12 rounded-lg flex items-center justify-center transition-all ${
                  answer?.selectedOptionId === option.id
                    ? 'bg-amber-400 text-white'
                    : index < ratingOptions.findIndex(o => o.id === answer?.selectedOptionId)
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                }`}
              >
                <Star
                  size={20}
                  className={answer?.selectedOptionId === option.id ? 'fill-current' : ''}
                />
              </button>
            ))}
            {answer?.selectedOptionId && (
              <span className="ml-2 text-sm font-semibold text-amber-600">
                {ratingOptions.find(o => o.id === answer.selectedOptionId)?.label || answer.selectedOptionId} / {maxRating}
              </span>
            )}
          </div>
        );

      case 'MULTIPLE_CHOICE':
        return (
          <div className="space-y-2">
            {question.options.map(option => {
              const isSelected = answer?.selectedOptionIds?.includes(option.id);
              return (
                <label
                  key={option.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-blue-400 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected || false}
                    onChange={e => {
                      const currentIds = answer?.selectedOptionIds || [];
                      const newIds = e.target.checked
                        ? [...currentIds, option.id]
                        : currentIds.filter(id => id !== option.id);
                      handleAnswerChange(question.id, { selectedOptionIds: newIds });
                    }}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm text-slate-700">{option.label}</span>
                </label>
              );
            })}
          </div>
        );

      default:
        return (
          <textarea
            value={answer?.answerText || ''}
            onChange={e => handleAnswerChange(question.id, { answerText: e.target.value })}
            placeholder="Type your answer here..."
            rows={4}
            className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm font-medium text-black outline-none focus:border-blue-400 resize-none"
          />
        );
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const answeredCount = Object.keys(answers).filter(qId => {
    const a = answers[qId];
    return a.answerText?.trim() || a.selectedOptionId || (a.selectedOptionIds && a.selectedOptionIds.length > 0);
  }).length;

  return (
    <div className="fixed inset-0 bg-black/45 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[680px] max-w-[94%] max-h-[94vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-7 py-5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-violet-100 flex items-center justify-center">
              <FileText size={18} className="text-violet-600" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 m-0">{review.templateName}</h3>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Due: {formatDate(review.dueDate)} • {answeredCount}/{totalQuestions} answered
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[10px] border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors"
          >
            <X size={18} className="text-slate-400" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="px-7 py-3 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">
              {isLastStep ? 'Review & Submit' : `Question ${currentStep + 1} of ${totalQuestions}`}
            </span>
            <span className="text-xs font-bold text-violet-600">
              {Math.round(((isLastStep ? totalQuestions : currentStep) / totalQuestions) * 100)}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-violet-500 rounded-full transition-all duration-300"
              style={{ width: `${((isLastStep ? totalQuestions : currentStep) / totalQuestions) * 100}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-7 py-7">
          {!isLastStep && currentQuestion ? (
            <div className="space-y-6">
              {/* Question */}
              <div>
                <div className="flex items-start gap-2 mb-4">
                  <span className="text-base font-bold text-slate-900 leading-relaxed">
                    {currentQuestion.question}
                  </span>
                  {currentQuestion.isRequired && (
                    <span className="text-red-500 text-sm font-bold">*</span>
                  )}
                </div>

                {currentQuestion.helpText && (
                  <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg mb-4">
                    <HelpCircle size={14} className="text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-700">{currentQuestion.helpText}</p>
                  </div>
                )}

                {currentQuestion.linkedTaskName && (
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-[10px] font-bold px-2 py-1 rounded bg-slate-100 text-slate-600">
                      Related to: {currentQuestion.linkedTaskName}
                    </span>
                  </div>
                )}

                {renderQuestionInput(currentQuestion)}
              </div>
            </div>
          ) : (
            /* Final step - Summary */
            <div className="space-y-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-violet-100 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={32} className="text-violet-600" />
                </div>
                <h4 className="text-lg font-bold text-slate-900 mb-1">Ready to Submit?</h4>
                <p className="text-sm text-slate-500">Review your answers before submitting</p>
              </div>

              {/* Answers summary */}
              <div className="bg-slate-50 rounded-xl border border-slate-200 divide-y divide-slate-200">
                {questions.map((q, idx) => {
                  const answer = answers[q.id];
                  let displayAnswer = '—';
                  
                  if (answer) {
                    if (answer.answerText) {
                      displayAnswer = answer.answerText;
                    } else if (answer.selectedOptionId) {
                      const option = q.options.find(o => o.id === answer.selectedOptionId);
                      displayAnswer = option?.label || answer.selectedOptionId;
                    } else if (answer.selectedOptionIds?.length) {
                      displayAnswer = answer.selectedOptionIds
                        .map(id => q.options.find(o => o.id === id)?.label || id)
                        .join(', ');
                    }
                  }

                  return (
                    <div key={q.id} className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-slate-500 mb-1">Question {idx + 1}</p>
                          <p className="text-sm text-slate-700">{q.question}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCurrentStep(idx)}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="mt-2 p-2 bg-white rounded-lg border border-slate-200">
                        <p className={`text-sm ${answer ? 'text-slate-900' : 'text-slate-400 italic'}`}>
                          {displayAnswer}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Overall comment */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
                  <MessageSquare size={12} className="inline mr-1" />
                  Additional Comments (Optional)
                </label>
                <textarea
                  value={overallComment}
                  onChange={e => setOverallComment(e.target.value)}
                  placeholder="Any additional feedback or comments..."
                  rows={3}
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm font-medium text-black outline-none focus:border-blue-400 resize-none"
                />
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
              <AlertCircle size={14} className="text-red-500 shrink-0" />
              <p className="text-xs text-red-600 font-semibold">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-7 py-5 border-t border-slate-200 shrink-0 bg-slate-50/80">
          <button
            onClick={currentStep === 0 ? onClose : handlePrev}
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-white text-slate-800 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            {currentStep === 0 ? 'Cancel' : 'Previous'}
          </button>

          {isLastStep ? (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className={`px-7 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 transition-colors ${
                submitting
                  ? 'bg-slate-400 text-white cursor-not-allowed'
                  : 'bg-[#0a0f1a] text-white cursor-pointer hover:bg-slate-800'
              }`}
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <Send size={14} />
              Submit Review
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="px-7 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 bg-[#0a0f1a] text-white cursor-pointer hover:bg-slate-800 transition-colors"
            >
              Next
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}