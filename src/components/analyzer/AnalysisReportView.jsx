import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  GraduationCap,
  Briefcase,
  Layout,
  Download,
  Printer,
  ArrowRight,
  RotateCcw,
  ShieldCheck,
  FileText,
  Brain,
} from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import CircularProgress from '../common/CircularProgress';
import ProgressBar from '../common/ProgressBar';

const BAR_COLORS = ['#D65D8B', '#E88EAF', '#A83F70', '#C24B7C', '#20A486'];

const PRIORITY_TONE = {
  High: 'error',
  Medium: 'warning',
  Low: 'neutral',
};

function formatDate(value) {
  if (!value) return '';
  const d = new Date(value.includes('T') ? value : value.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatFileSize(bytes) {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildDownloadableHtmlReport(analysis) {
  const criteriaRows = (analysis.scoringCriteria || [])
    .map(
      (c) => `<tr>
        <td>${escapeHtml(c.criterion)}</td>
        <td>${escapeHtml(c.weight)}</td>
        <td><strong>${escapeHtml(c.score)}/100</strong></td>
      </tr>`
    )
    .join('');

  const listItems = (arr) =>
    (arr || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  const recommendationsHtml = (analysis.recommendations || [])
    .map(
      (r) => `<div class="rec">
        <div class="rec-head"><strong>${escapeHtml(r.area)}</strong> <span class="badge">${escapeHtml(r.priority)} Priority</span></div>
        <p>${escapeHtml(r.action)}</p>
        ${r.reason ? `<p class="muted">${escapeHtml(r.reason)}</p>` : ''}
      </div>`
    )
    .join('');

  const rewritesHtml = (analysis.suggestedRewrites || [])
    .map(
      (w) => `<div class="rewrite">
        <div class="muted"><strong>${escapeHtml(w.section)}</strong></div>
        <div class="grid2">
          <div class="box before"><strong>Original</strong><p>${escapeHtml(w.original)}</p></div>
          <div class="box after"><strong>Suggested Rewrite</strong><p>${escapeHtml(w.suggested)}</p></div>
        </div>
        ${w.rationale ? `<p class="muted">${escapeHtml(w.rationale)}</p>` : ''}
      </div>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Resume Analysis Report — ${escapeHtml(analysis.sourceName || 'Resume')}</title>
<style>
  body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #30232B; background: #FFF5F8; margin: 0; padding: 32px; line-height: 1.55; }
  .wrap { max-width: 860px; margin: 0 auto; background: #FFFFFF; border: 1px solid #F1DDE5; border-radius: 18px; padding: 32px; }
  h1, h2, h3 { color: #49243B; margin-top: 0; }
  h1 { font-size: 24px; margin-bottom: 4px; }
  h2 { font-size: 16px; border-bottom: 1px solid #F1DDE5; padding-bottom: 6px; margin-top: 26px; }
  .meta { color: #887783; font-size: 12px; margin-bottom: 20px; }
  .scores { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .score-card { background: #FFF5F8; border: 1px solid #F1DDE5; border-radius: 14px; padding: 16px; }
  .score-big { font-size: 36px; font-weight: 800; color: #D65D8B; line-height: 1.1; }
  .badge { display: inline-block; padding: 2px 10px; border-radius: 999px; background: #FCE7EF; color: #A83F70; font-size: 11px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #F1DDE5; }
  th { color: #49243B; background: #FFF5F8; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .box { border-radius: 12px; padding: 12px; border: 1px solid #F1DDE5; font-size: 13px; }
  .before { background: #FDECEF; border-color: #F7CBD2; }
  .after { background: #E7F6F2; border-color: #B8E6DB; }
  .rec, .rewrite { border: 1px solid #F1DDE5; border-radius: 12px; padding: 12px; margin-bottom: 10px; font-size: 13px; }
  .rec-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  .muted { color: #887783; font-size: 12px; }
  .chip { display: inline-block; margin: 3px 4px 3px 0; padding: 3px 9px; border-radius: 999px; background: #FCE7EF; color: #A83F70; font-size: 12px; font-weight: 600; }
  ul { padding-left: 18px; margin: 6px 0; font-size: 13px; }
  @media print { body { background: #FFFFFF; padding: 0; } .wrap { border: none; padding: 0; } }
</style>
</head>
<body>
<div class="wrap">
  <h1>CareerAI Resume Analysis Report</h1>
  <div class="meta">
    Document: <strong>${escapeHtml(analysis.sourceName || 'Resume')}</strong> ·
    Analyzed: ${escapeHtml(formatDate(analysis.createdAt))}
    ${analysis.model ? ` · Model: ${escapeHtml(analysis.model)}` : ''}
  </div>

  <div class="scores">
    <div class="score-card">
      <div class="muted">Overall Resume Score</div>
      <div class="score-big">${escapeHtml(analysis.overallScore)}/100</div>
      <p style="font-size:13px;margin:8px 0 0;">${escapeHtml(analysis.summaryVerdict)}</p>
    </div>
    <div class="score-card">
      <div class="muted">ATS Compatibility (Estimated — not a guarantee)</div>
      <div class="score-big" style="color:#20A486;">${escapeHtml(analysis.atsEstimate)}%</div>
      <p style="font-size:13px;margin:8px 0 0;">${escapeHtml(analysis.atsFeedback)}</p>
    </div>
  </div>

  <h2>Transparent Scoring Breakdown</h2>
  <table>
    <thead><tr><th>Criterion</th><th>Weight</th><th>Score</th></tr></thead>
    <tbody>${criteriaRows}</tbody>
  </table>

  <h2>Skills Analysis</h2>
  <p style="font-size:13px;">${escapeHtml(analysis.skillsAnalysis?.summary || '')}</p>
  <div>${(analysis.skillsAnalysis?.detected || []).map((s) => `<span class="chip">${escapeHtml(s)}</span>`).join('')}</div>
  ${analysis.skillsAnalysis?.strengths ? `<p style="font-size:13px;"><strong>Strengths:</strong> ${escapeHtml(analysis.skillsAnalysis.strengths)}</p>` : ''}
  ${analysis.skillsAnalysis?.gaps ? `<p style="font-size:13px;"><strong>Gaps / Unclear Areas:</strong> ${escapeHtml(analysis.skillsAnalysis.gaps)}</p>` : ''}

  <h2>Strengths &amp; Weaknesses</h2>
  <div class="grid2">
    <div class="box after"><strong>Strengths</strong><ul>${listItems(analysis.strengths)}</ul></div>
    <div class="box before"><strong>Weaknesses &amp; Missing Info</strong><ul>${listItems(analysis.weaknesses)}</ul></div>
  </div>

  <h2>Education Evaluation</h2>
  <p style="font-size:13px;">${escapeHtml(analysis.educationEvaluation?.feedback || '')}</p>
  <ul>${listItems(analysis.educationEvaluation?.highlights)}</ul>

  <h2>Experience &amp; Project Evaluation</h2>
  <p style="font-size:13px;">${escapeHtml(analysis.experienceProjectEvaluation?.feedback || '')}</p>
  <ul>${listItems(analysis.experienceProjectEvaluation?.highlights)}</ul>

  <h2>Formatting &amp; Readability Feedback</h2>
  <p style="font-size:13px;">${escapeHtml(analysis.formattingFeedback?.feedback || '')}</p>
  <ul>${listItems(analysis.formattingFeedback?.checklist)}</ul>

  ${(analysis.missingKeywords || []).length ? `<h2>Missing Details / Keywords to Consider</h2><div>${analysis.missingKeywords.map((k) => `<span class="chip">${escapeHtml(k)}</span>`).join('')}</div>` : ''}

  ${recommendationsHtml ? `<h2>Specific Improvement Recommendations</h2>${recommendationsHtml}` : ''}
  ${rewritesHtml ? `<h2>Suggested Rewrites (Grounded in Uploaded Resume)</h2>${rewritesHtml}` : ''}

  <p class="muted" style="margin-top:28px;border-top:1px solid #F1DDE5;padding-top:12px;">
    Generated by CareerAI. Scores are transparent AI-assisted estimates; ATS compatibility is not a guarantee. Never add unverified claims or fake metrics to your resume.
  </p>
</div>
</body>
</html>`;
}

export default function AnalysisReportView({ analysis, onAnalyzeAnother }) {
  if (!analysis) return null;

  const handleDownloadReport = () => {
    const html = buildDownloadableHtmlReport(analysis);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = String(analysis.sourceName || 'resume')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .slice(0, 60);
    a.href = url;
    a.download = `resume-analysis-${safeName || 'report'}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const breakdownData = (analysis.breakdown || []).map((item, idx) => ({
    ...item,
    color: BAR_COLORS[idx % BAR_COLORS.length],
  }));

  const scoreLabel =
    analysis.overallScore >= 80
      ? 'Strong Resume'
      : analysis.overallScore >= 60
        ? 'Solid Foundation'
        : 'Needs Strengthening';

  return (
    <div className="space-y-5 print-only-area">
      {/* Header Toolbar */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-pink-soft-gradient border-brand-soft/80">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="pink" dot>
              {analysis.sourceType === 'upload' ? 'Uploaded Resume Analysis' : 'Saved Resume Analysis'}
            </Badge>
            {analysis.meta?.fileType && analysis.meta.fileType !== 'saved' && (
              <Badge tone="neutral">{analysis.meta.fileType.toUpperCase()}</Badge>
            )}
            {analysis.model && <Badge tone="neutral">{analysis.model}</Badge>}
          </div>
          <h2 className="text-xl font-extrabold text-brand-plum truncate flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-primary shrink-0" />
            {analysis.sourceName || 'Resume Report'}
          </h2>
          <p className="text-xs text-brand-muted">
            Analyzed {formatDate(analysis.createdAt)}
            {analysis.meta?.wordCount ? ` · ${analysis.meta.wordCount} words` : ''}
            {analysis.meta?.pageCount ? ` · ${analysis.meta.pageCount} page${analysis.meta.pageCount === 1 ? '' : 's'}` : ''}
            {analysis.meta?.sizeBytes ? ` · ${formatFileSize(analysis.meta.sizeBytes)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 no-print shrink-0">
          <Button variant="outline" size="sm" onClick={handleDownloadReport}>
            <Download className="w-4 h-4" />
            Download Report
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="w-4 h-4" />
            Print / PDF
          </Button>
          {onAnalyzeAnother && (
            <Button size="sm" onClick={onAnalyzeAnother}>
              <RotateCcw className="w-4 h-4" />
              Analyze Another
            </Button>
          )}
        </div>
      </Card>

      {/* Overall Score + Section Chart */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 flex flex-col items-center justify-center text-center gap-4">
          <div className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Overall Resume Score
          </div>
          <CircularProgress
            value={analysis.overallScore || 0}
            size={168}
            strokeWidth={13}
            color="gradient"
            label="Out of 100"
            sublabel={scoreLabel}
            idSuffix={`report-${analysis.id || 'active'}`}
          />
          {analysis.summaryVerdict && (
            <p className="text-xs text-brand-muted leading-relaxed">{analysis.summaryVerdict}</p>
          )}

          <div className="w-full p-3.5 rounded-2xl bg-brand-blush/70 border border-brand-border space-y-2 text-left">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-brand-plum inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-success" />
                ATS Compatibility (Est.)
              </span>
              <span className="font-extrabold text-brand-success tabular-nums">
                {analysis.atsEstimate}%
              </span>
            </div>
            <ProgressBar value={analysis.atsEstimate || 0} color="success" height="h-2" />
            <p className="text-[10.5px] text-brand-muted leading-snug">
              {analysis.atsFeedback || 'Estimated based on standard headings and readable text — not a guarantee of ATS passage.'}
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-brand-plum">Transparent Score Breakdown</h3>
            <p className="text-xs text-brand-muted mt-0.5">
              Overall score is weighted: Experience &amp; Projects (30%), Skills (20%), ATS Est. (20%), Education (15%), Formatting (15%)
            </p>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#49243B' }} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#887783' }} />
                <Tooltip
                  cursor={{ fill: '#FFF5F8' }}
                  contentStyle={{ borderRadius: '12px', borderColor: '#F1DDE5', fontSize: '12px' }}
                />
                <Bar dataKey="score" name="Score (0–100)" radius={[8, 8, 4, 4]} maxBarSize={52}>
                  {breakdownData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-brand-border/70">
            {breakdownData.map((b) => (
              <div key={b.name} className="p-2.5 rounded-xl bg-brand-blush/60 text-center">
                <div className="text-[10.5px] font-semibold text-brand-muted truncate">{b.name}</div>
                <div className="text-lg font-extrabold text-brand-plum tabular-nums leading-tight">
                  {b.score}
                </div>
                {b.weight && (
                  <div className="text-[10px] text-brand-deep font-medium">Weight {b.weight}%</div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid md:grid-cols-2 gap-5">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-brand-success" />
            <h3 className="text-base font-bold text-brand-plum">Resume Strengths</h3>
          </div>
          {(analysis.strengths || []).length === 0 ? (
            <p className="text-xs text-brand-muted">No specific strengths highlighted.</p>
          ) : (
            <ul className="space-y-2.5">
              {analysis.strengths.map((s, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-brand-text bg-[#E7F6F2]/60 border border-[#B8E6DB]/70 rounded-xl p-3"
                >
                  <CheckCircle2 className="w-4 h-4 text-brand-success shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-brand-warning" />
            <h3 className="text-base font-bold text-brand-plum">Weaknesses &amp; Missing Information</h3>
          </div>
          {(analysis.weaknesses || []).length === 0 ? (
            <p className="text-xs text-brand-muted">No weaknesses recorded.</p>
          ) : (
            <ul className="space-y-2.5">
              {analysis.weaknesses.map((w, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-brand-text bg-[#FDF4E6]/70 border border-[#F6DFB5]/80 rounded-xl p-3"
                >
                  <AlertTriangle className="w-4 h-4 text-brand-warning shrink-0 mt-0.5" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Skills Analysis */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-brand-primary" />
            <h3 className="text-base font-bold text-brand-plum">Skills Analysis</h3>
          </div>
          <Badge tone="pink">{(analysis.skillsAnalysis?.detected || []).length} detected in text</Badge>
        </div>

        {analysis.skillsAnalysis?.summary && (
          <p className="text-sm text-brand-text/90 leading-relaxed">
            {analysis.skillsAnalysis.summary}
          </p>
        )}

        {(analysis.skillsAnalysis?.detected || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {analysis.skillsAnalysis.detected.map((skill) => (
              <Badge key={skill} tone="pink">{skill}</Badge>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-3.5">
          {analysis.skillsAnalysis?.strengths && (
            <div className="p-3.5 rounded-xl bg-brand-blush/60 border border-brand-border space-y-1">
              <div className="text-xs font-bold text-brand-plum">Skills Strengths</div>
              <p className="text-xs text-brand-muted leading-relaxed">{analysis.skillsAnalysis.strengths}</p>
            </div>
          )}
          {analysis.skillsAnalysis?.gaps && (
            <div className="p-3.5 rounded-xl bg-brand-blush/60 border border-brand-border space-y-1">
              <div className="text-xs font-bold text-brand-plum">Unclear or Missing Areas</div>
              <p className="text-xs text-brand-muted leading-relaxed">{analysis.skillsAnalysis.gaps}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Section-by-Section Feedback */}
      <div className="grid md:grid-cols-3 gap-5">
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-brand-primary" />
              <h3 className="text-sm font-bold text-brand-plum">Education Evaluation</h3>
            </div>
            <Badge tone="neutral">{analysis.educationEvaluation?.score ?? 0}/100</Badge>
          </div>
          <p className="text-xs text-brand-muted leading-relaxed">
            {analysis.educationEvaluation?.feedback || 'No education feedback available.'}
          </p>
          {(analysis.educationEvaluation?.highlights || []).length > 0 && (
            <ul className="space-y-1.5 text-xs text-brand-text/90">
              {analysis.educationEvaluation.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary mt-1.5 shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-brand-primary" />
              <h3 className="text-sm font-bold text-brand-plum">Experience &amp; Projects</h3>
            </div>
            <Badge tone="neutral">{analysis.experienceProjectEvaluation?.score ?? 0}/100</Badge>
          </div>
          <p className="text-xs text-brand-muted leading-relaxed">
            {analysis.experienceProjectEvaluation?.feedback || 'No experience/project feedback available.'}
          </p>
          {(analysis.experienceProjectEvaluation?.highlights || []).length > 0 && (
            <ul className="space-y-1.5 text-xs text-brand-text/90">
              {analysis.experienceProjectEvaluation.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary mt-1.5 shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layout className="w-4 h-4 text-brand-primary" />
              <h3 className="text-sm font-bold text-brand-plum">Formatting &amp; Readability</h3>
            </div>
            <Badge tone="neutral">{analysis.formattingFeedback?.score ?? 0}/100</Badge>
          </div>
          <p className="text-xs text-brand-muted leading-relaxed">
            {analysis.formattingFeedback?.feedback || 'No formatting feedback available.'}
          </p>
          {(analysis.formattingFeedback?.checklist || []).length > 0 && (
            <ul className="space-y-1.5 text-xs text-brand-text/90">
              {analysis.formattingFeedback.checklist.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Missing Keywords / Concepts */}
      {(analysis.missingKeywords || []).length > 0 && (
        <Card className="space-y-3">
          <h3 className="text-base font-bold text-brand-plum">Missing Details / Keywords to Consider</h3>
          <p className="text-xs text-brand-muted">
            Only add technologies, tools, or keywords you have genuinely learned or used.
          </p>
          <div className="flex flex-wrap gap-2">
            {analysis.missingKeywords.map((kw) => (
              <Badge key={kw} tone="error">{kw}</Badge>
            ))}
          </div>
        </Card>
      )}

      {/* Specific Improvement Recommendations */}
      {(analysis.recommendations || []).length > 0 && (
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-brand-plum">Specific Improvement Recommendations</h3>
          <div className="grid md:grid-cols-2 gap-3.5">
            {analysis.recommendations.map((rec, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl bg-brand-blush/55 border border-brand-border space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-brand-plum">{rec.area}</span>
                  <Badge tone={PRIORITY_TONE[rec.priority] || 'warning'}>{rec.priority} Priority</Badge>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-brand-plum leading-snug">{rec.action}</p>
                {rec.reason && (
                  <p className="text-xs text-brand-muted leading-relaxed">{rec.reason}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Suggested Rewrites */}
      {(analysis.suggestedRewrites || []).length > 0 && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-primary" />
            <div>
              <h3 className="text-base font-bold text-brand-plum">Suggested Section Rewrites</h3>
              <p className="text-xs text-brand-muted">
                Truthful rewrites of weak lines found in your uploaded resume — no invented metrics or claims
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {analysis.suggestedRewrites.map((rw, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-brand-blush/50 border border-brand-border space-y-2.5"
              >
                <div className="grid md:grid-cols-12 gap-3 items-stretch">
                  <div className="md:col-span-5 p-3 rounded-xl bg-white border border-[#F7CBD2]">
                    <Badge tone="error" className="mb-1.5">Original · {rw.section}</Badge>
                    <p className="text-xs text-brand-muted leading-relaxed">{rw.original}</p>
                  </div>
                  <div className="hidden md:flex md:col-span-1 items-center justify-center text-brand-primary">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                  <div className="md:col-span-6 p-3 rounded-xl bg-white border border-[#B8E6DB]">
                    <Badge tone="success" className="mb-1.5">Suggested Rewrite</Badge>
                    <p className="text-xs text-brand-plum font-medium leading-relaxed">{rw.suggested}</p>
                  </div>
                </div>
                {rw.rationale && (
                  <p className="text-[11px] text-brand-deep bg-brand-light/50 px-3 py-1.5 rounded-lg">
                    <strong>Why this improves clarity:</strong> {rw.rationale}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
