import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, BookOpen, MessageSquare, Sparkles, ArrowRight, ChevronDown } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { siteFaqs } from '../data/siteContent';
import { useApp } from '../context/AppContext';

export default function HelpSupport() {
  const { addToast } = useApp();
  const [openIdx, setOpenIdx] = useState(0);
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) {
      addToast('Please describe your question before sending.', 'error');
      return;
    }
    setMessage('');
    addToast('Feedback recorded locally! Backend support inbox will connect later.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        label="Account"
        title="Help & Support"
        description="Quick guides, frequently asked questions, and tips for getting the most out of CareerAI."
      />

      <div className="grid md:grid-cols-3 gap-5">
        <Card hover className="space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-brand-light text-brand-primary flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-brand-plum">Start with Resume Studio</h3>
          <p className="text-xs text-brand-muted leading-relaxed">
            Add your real projects and education once, switch between 3 ATS-friendly templates, and export via PDF print.
          </p>
          <Link to="/resume-creator" className="inline-flex items-center gap-1 text-xs font-bold text-brand-deep hover:text-brand-primary pt-1">
            Open Resume Creator <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>

        <Card hover className="space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#E7F6F2] text-brand-success flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-brand-plum">Connect Future Backend</h3>
          <p className="text-xs text-brand-muted leading-relaxed">
            All sample AI calls live cleanly in <code className="px-1.5 py-0.5 rounded bg-brand-blush text-brand-deep text-[11px]">src/services/apiService.js</code> for an effortless Express + Gemini hookup.
          </p>
        </Card>

        <Card hover className="space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#FDF4E6] text-brand-warning flex items-center justify-center">
            <HelpCircle className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-brand-plum">Honesty Guarantee</h3>
          <p className="text-xs text-brand-muted leading-relaxed">
            This platform never invents fake internships, certificates, or scores on your resume. Sample items are always labelled.
          </p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-3">
          <h3 className="text-lg font-bold text-brand-plum">Frequently Asked Questions</h3>
          <div className="space-y-2.5">
            {siteFaqs.map((faq, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={faq.q} className="rounded-xl border border-brand-border overflow-hidden">
                  <button
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-bold text-brand-plum hover:bg-brand-blush/50"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-brand-primary shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 pt-2 text-xs text-brand-muted leading-relaxed border-t border-brand-border/60 bg-brand-blush/30">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand-primary" />
            <h3 className="text-lg font-bold text-brand-plum">Send Feedback (Demo)</h3>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share a feature idea or question about the workspace..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-brand-border bg-brand-blush/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
            <Button type="submit" size="sm" className="w-full">Submit Message</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
