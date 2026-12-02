// COE224: Assembly Language Studio - Interactive Modules Index (Chapters 1-7)

import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { Binary, Cpu, Code2, Database, Layers, GitBranch, Repeat, ArrowRight, Play } from 'lucide-react';

export const ModulesIndex: React.FC = () => {
  const { t, tNodes } = useI18n();
  const modules = [
    {
      ch: 1,
      title: t('modulesIndex.chapters.c1Title'),
      desc: t('modulesIndex.chapters.c1Desc'),
      icon: Binary,
      color: 'from-blue-500/20 to-sky-500/10 text-sky-400 border-sky-500/30',
    },
    {
      ch: 2,
      title: t('modulesIndex.chapters.c2Title'),
      desc: t('modulesIndex.chapters.c2Desc'),
      icon: Cpu,
      color: 'from-teal-500/20 to-emerald-500/10 text-teal-400 border-teal-500/30',
    },
    {
      ch: 3,
      title: t('modulesIndex.chapters.c3Title'),
      desc: t('modulesIndex.chapters.c3Desc'),
      icon: Code2,
      color: 'from-purple-500/20 to-indigo-500/10 text-purple-400 border-purple-500/30',
    },
    {
      ch: 4,
      title: t('modulesIndex.chapters.c4Title'),
      desc: t('modulesIndex.chapters.c4Desc'),
      icon: Database,
      color: 'from-amber-500/20 to-orange-500/10 text-amber-400 border-amber-500/30',
    },
    {
      ch: 5,
      title: t('modulesIndex.chapters.c5Title'),
      desc: t('modulesIndex.chapters.c5Desc'),
      icon: Layers,
      color: 'from-rose-500/20 to-pink-500/10 text-rose-400 border-rose-500/30',
    },
    {
      ch: 6,
      title: t('modulesIndex.chapters.c6Title'),
      desc: t('modulesIndex.chapters.c6Desc'),
      icon: GitBranch,
      color: 'from-emerald-500/20 to-green-500/10 text-emerald-400 border-emerald-500/30',
    },
    {
      ch: 7,
      title: t('modulesIndex.chapters.c7Title'),
      desc: t('modulesIndex.chapters.c7Desc'),
      icon: Repeat,
      color: 'from-cyan-500/20 to-blue-500/10 text-cyan-400 border-cyan-500/30',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 text-slate-100">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-100/80 via-white to-slate-100/90 dark:from-sky-950/60 dark:via-slate-900 dark:to-slate-950 border border-sky-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl dark:shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 border border-sky-200 text-sky-700 dark:bg-sky-500/10 dark:border-sky-500/20 dark:text-sky-400 text-xs font-semibold">
            <span>{t('modulesIndex.badge')}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('modulesIndex.heading')}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm max-w-2xl leading-relaxed">
            {t('modulesIndex.subtitle')}
          </p>
        </div>

        <Link
          to="/playground"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm shadow-lg shadow-sky-600/20 transition shrink-0"
        >
          <Play size={16} fill="currentColor" />
          <span>{t('modulesIndex.openFullIde')}</span>
        </Link>
      </div>

      {/* Chapters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map(({ ch, title, desc, icon: Icon, color }) => (
          <Link
            key={ch}
            to={`/chapters/${ch}`}
            className="group relative bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-xl p-5 shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-lg border bg-gradient-to-br ${color}`}>
                  <Icon size={20} />
                </div>
                <span dir="ltr" className="text-xs font-mono font-bold text-slate-500 group-hover:text-slate-400">
                  {t('modulesIndex.chapterBadge', { ch })}
                </span>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-100 group-hover:text-sky-300 transition line-clamp-2 leading-snug">
                  {tNodes('modulesIndex.chapterHeading', { ch, title })}
                </h2>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed line-clamp-3">
                  {desc}
                </p>
              </div>
            </div>

            <div className="pt-4 mt-2 border-t border-slate-800/80 flex items-center justify-between text-xs font-semibold text-sky-400 group-hover:text-sky-300">
              <span>{t('modulesIndex.launchLab')}</span>
              <ArrowRight size={14} className="rtl:rotate-180 group-hover:ltr:translate-x-1 group-hover:rtl:-translate-x-1 transition" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
