'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FileCheck, ArrowRight, ShieldCheck, ExternalLink, Layers } from 'lucide-react';
import { IntellectualPropertyRecord } from '@/types';
import { INITIAL_IP_RECORDS } from '@/lib/data/seedData';

interface PatentMomentProps {
  ipRecords?: IntellectualPropertyRecord[];
}

export const PatentMoment: React.FC<PatentMomentProps> = ({ ipRecords }) => {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const records = (ipRecords && ipRecords.length > 0 ? ipRecords : INITIAL_IP_RECORDS)
    .filter((r) => r.published !== false)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

  if (records.length === 0) return null;

  return (
    <section
      id="intellectual-property"
      data-nav-theme="dark"
      className="py-24 bg-[#080808] text-white border-t border-white/10 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 relative z-10">
        <div className="text-center flex flex-col items-center mb-14">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-300 mb-4 border border-white/20 px-3 py-1 rounded-full flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-white" aria-hidden="true" />
            <span>INTELLECTUAL PROPERTY PORTFOLIO</span>
          </span>

          <h2 className="text-[clamp(2rem,5.2vw,4.5rem)] font-extrabold tracking-tight text-white max-w-4xl leading-[0.95] mb-5">
            IDEAS DOCUMENTED AS{' '}
            <span className="text-neutral-300">INTELLECTUAL PROPERTY.</span>
          </h2>

          <p className="text-sm sm:text-base text-neutral-300 max-w-2xl leading-relaxed">
            Official intellectual property filings in India covering both a published software &amp; AI patent application and a registered industrial hardware design.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {records.map((ip) => {
            const isPatentApp = ip.type === 'Patent Application';
            const imgUrl = !brokenImages[ip.id] ? ip.coverImageUrl : undefined;

            return (
              <article
                key={ip.id}
                className="bg-[#141414] border border-white/15 rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xl hover:border-white/35 transition-colors"
              >
                {imgUrl && (
                  <div className="relative w-full aspect-[16/9] bg-neutral-900 border-b border-white/10">
                    <Image
                      src={imgUrl}
                      alt={ip.coverImageAlt || ip.title}
                      fill
                      loading="lazy"
                      unoptimized={Boolean(imgUrl.startsWith('/api/'))}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [ip.id]: true }))}
                      className="object-cover"
                    />
                  </div>
                )}

                <div className="p-7 sm:p-8 flex flex-col justify-between flex-1 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-neutral-300 mb-4 border-b border-white/10 pb-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-white text-black font-bold rounded text-[10px] uppercase">
                        {isPatentApp ? <FileCheck className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
                        <span>{ip.type}</span>
                      </span>
                      <span className="text-neutral-400">{ip.issuingAuthority || 'The Patent Office, India'}</span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-3 leading-snug">
                      {ip.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed mb-5">
                      {ip.description}
                    </p>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-[#0D0D0D] border border-white/10 rounded-xl text-xs font-mono">
                      {ip.applicationNumber && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Patent Application No.</dt>
                          <dd className="text-white font-bold mt-0.5">{ip.applicationNumber}</dd>
                        </div>
                      )}
                      {ip.designNumber && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Design Registration No.</dt>
                          <dd className="text-white font-bold mt-0.5">{ip.designNumber}</dd>
                        </div>
                      )}
                      {ip.filingDate && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Filed</dt>
                          <dd className="text-neutral-200 mt-0.5">{ip.filingDate}</dd>
                        </div>
                      )}
                      {ip.registrationDate && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Registered</dt>
                          <dd className="text-neutral-200 mt-0.5">{ip.registrationDate}</dd>
                        </div>
                      )}
                      {ip.publicationDate && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Published</dt>
                          <dd className="text-neutral-200 mt-0.5">{ip.publicationDate}</dd>
                        </div>
                      )}
                      {ip.certificateIssueDate && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Certificate Issued</dt>
                          <dd className="text-neutral-200 mt-0.5">{ip.certificateIssueDate}</dd>
                        </div>
                      )}
                      {ip.journalNumber && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Publication Journal</dt>
                          <dd className="text-neutral-200 mt-0.5">{ip.journalNumber}</dd>
                        </div>
                      )}
                      {ip.classNumber && (
                        <div>
                          <dt className="text-[10px] text-neutral-400 uppercase">Class</dt>
                          <dd className="text-neutral-200 mt-0.5">{ip.classNumber}</dd>
                        </div>
                      )}
                      <div className="sm:col-span-2 pt-2 border-t border-white/10">
                        <dt className="text-[10px] text-neutral-400 uppercase">
                          {isPatentApp ? 'First Inventor' : 'Owner / Applicant'}
                        </dt>
                        <dd className="text-white font-semibold mt-0.5">
                          {isPatentApp ? 'Mohanasundaram B' : ip.applicant || 'Mohanasundaram B'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href={`/intellectual-property/${ip.slug}`}
                      className="inline-flex items-center gap-2 text-xs font-mono font-bold text-white uppercase hover:underline"
                    >
                      <span>View Official Record Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {ip.documentUrl && (
                      <a
                        href={ip.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-neutral-300 hover:text-white"
                      >
                        <span>Certificate Document</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
