import {identity, identityIs, onIdentityChange, scopedKey, scopedStore} from './identity.8.9.171.mjs';
const examLocal = scopedStore(() => globalThis.localStorage);
const examTab = scopedStore(() => globalThis.sessionStorage);
/**
 * ============================================================================
 * FENUP X — YAZILIYA HAZIRLIK / 7. SINIF SENARYO 2 PİLOT MOTORU (exam-engine.js)
 * Bağımsız SPA Modül Motoru, Pardus ETAP Dokunmatik Zırhı ve Öğrenci Akışı:
 * Senaryo Seçimi → Tercih → Konu Çalışma / Prova → Öz Değerlendirme → Özet
 * ============================================================================
 */

'use strict';

import { GRADE7_QUESTION_POOL_VERSION, assignRecordedExamPoints, recordedCriteria, selectGrade7Exam } from './exam-grade7-v8-selection.8.9.70.js';

import { oyssCriteria, selectOyss } from './exam-oyss.8.9.158.js';

const CONTENT_REVISION = '6.0.1';
const GRADE5_CONTENT_REVISION = 'grade5-1d1y';
const GRADE5_V8980_POOL_VERSION = 'g5-nihai-v8.9.80';
const GRADE6_CONTENT_REVISION = 'grade6-1d1y';
const GRADE6_U1_POOL_VERSION = 'g6-u1-v2';

function isRecordedQuestionPool(version) {
    return version === GRADE7_QUESTION_POOL_VERSION || version === GRADE6_U1_POOL_VERSION || version === GRADE5_V8980_POOL_VERSION;
}
const ADMIN_POOL_REVISIONS = [GRADE5_CONTENT_REVISION, GRADE6_CONTENT_REVISION, CONTENT_REVISION];
export const CONTENT_V6_VERSION = (typeof window !== 'undefined' && window.__FENUPX_CONTENT_V6_VERSION__)
    ? String(window.__FENUPX_CONTENT_V6_VERSION__)
    : '8.9.62';
if (typeof window !== 'undefined' && !window.__FENUPX_CONTENT_V6_VERSION__) {
    window.__FENUPX_CONTENT_V6_VERSION__ = CONTENT_V6_VERSION;
}

const PRELOADED_STUDY_IMAGES = new Set();
if (typeof window !== 'undefined') {
    window.__FENUPX_PRELOADED_IMAGES__ = PRELOADED_STUDY_IMAGES;
}

function appendAssetVersion(url) {
    if (!url) return '';
    const v = (typeof window !== 'undefined' && window.__FENUPX_CONTENT_V6_VERSION__)
        ? String(window.__FENUPX_CONTENT_V6_VERSION__)
        : CONTENT_V6_VERSION;
    if (/[?&]v=/.test(url)) return url;
    return url + (url.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(v);
}

function preloadStudyCardImages(activeIndex) {
    if (typeof Image === 'undefined' || !Array.isArray(CARDS) || !CARDS.length) return;
    const targets = new Set([activeIndex - 1, activeIndex + 1, activeIndex + 2, activeIndex + 3]);
    if (activeIndex === 0) {
        targets.add(0);
        targets.add(1);
        targets.add(2);
        targets.add(3);
    }
    for (const idx of targets) {
        if (idx < 0 || idx >= CARDS.length) continue;
        const card = CARDS[idx];
        const asset = card?.visual?.asset;
        if (!asset) continue;
        const url = appendAssetVersion(ASSET_BASE + asset);
        if (PRELOADED_STUDY_IMAGES.has(url)) continue;
        PRELOADED_STUDY_IMAGES.add(url);
        try {
            const img = new Image();
            img.decoding = 'async';
            img.src = url;
        } catch (e) {}
    }
}

/**
 * GA4 & Analitik Güvenli Etkinlik Takip Sarmalayıcısı
 * gtag betiği engellense veya geç yüklense dahi hata fırlatmaz.
 */
export function trackFenUpEvent(eventName, eventParams) {
    try {
        if (typeof window !== 'undefined') {
            if (typeof window.trackFenUpEvent === 'function' && window.trackFenUpEvent !== trackFenUpEvent) {
                window.trackFenUpEvent(eventName, eventParams);
                return;
            }
            // Fail closed: only the consent-aware site event allowlist may send events.
        }
    } catch (e) {
        // Sessizce yut - kullanıcı deneyimini asla kesme
    }
}
// The site shell owns the consent-aware event function; never replace it.
const CONTENT_PATHS = {
    '6.0.0': 'data/exam/content-v6/',
    '6.0.1': 'data/exam/content-v6/',
    'grade5-1d1y': 'data/exam/grade-5/1d1y/',
    'grade6-1d1y': 'data/exam/grade-6/1d1y/'
};
let ASSET_BASE = 'data/exam/content-v6/';
let loadedRevision = null;
let activeDataRequest = null;
const dataVersions = new Map();
const resolvedDataCache = new Map();
const STORAGE_KEY = 'fenupx_exam_pilot_v1';
const TAB_STORAGE_KEY = 'fenupx_exam_pilot_tab_v1';

const names = { easy: 'Kolay', medium: 'Orta', hard: 'Zor' };

export const OUTCOME_ORDER = [
    "FB.5.1.1", "FB.5.1.2", "FB.5.1.3", "FB.5.1.4", "FB.5.2.1", "FB.5.2.2", "FB.5.2.3", "FB.5.2.4", "FB.5.3.1", "FB.5.3.2",
    "FB.6.1.1", "FB.6.1.2", "FB.6.1.3", "FB.6.1.4",
    "FB.6.2.1", "FB.6.2.2", "FB.6.2.3", "FB.6.3.1", "FB.6.3.2", "FB.6.3.3",
    "FB.6.3.4", "FB.6.3.5", "FB.6.3.6", "FB.6.3.7", "FB.6.3.8", "FB.6.3.9",
    "FB.6.4.1", "FB.6.4.2", "FB.6.4.3",
    "FB.7.1.1", "FB.7.1.2", "FB.7.1.3", "FB.7.1.4", "FB.7.1.5", "FB.7.2.1", "FB.7.2.2", "FB.7.2.3",
    "FB.7.3.1", "FB.7.3.2", "FB.7.3.3", "FB.7.3.4", "FB.7.3.5",
    "FB.7.3.6", "FB.7.3.7", "FB.7.3.8", "FB.7.3.9"
];

let DATA = null;
let CARDS = [];
let QUESTIONS = [];
let profiles = {};
let storageOK = true;
let lastSavedRaw = null;

// --- V8.0 İLERLEME SORGULAMA VE KALICI SIFIRLAMA API'LERİ ---
export function hasSavedProgress(type = null) {
    if (type === 'study') {
        const s = state.savedStudy;
        return !!(s && typeof s.cardIdx === 'number' && s.cardIdx >= 0 && (s.cardIdx > 0 || (Array.isArray(s.visitedCards) && s.visitedCards.length > 0)));
    }
    if (type === 'attempt' || type === 'practice') {
        const a = state.attempt;
        const isAttemptFinished = !!(a && (a.status === 'completed' || a.finished));
        return !!(a && Array.isArray(a.ids) && a.ids.length >= 6 && a.ids.length <= 9 && !isAttemptFinished);
    }
    return hasSavedProgress('study') || hasSavedProgress('attempt');
}

export function clearSavedProgress(type = 'all') {
    if (type === 'all') state.historicalGrade7Scenario5 = null;
    if (type === 'all' || type === 'study') {
        state.studyDeletedAt = Math.max(Date.now(),Number(state.savedStudy?.updatedAt||0)+1);
        state.savedStudy = null;
        state.studyCardIdx = 0;
        state.studySessionIsFresh = true;
    }
    if (type === 'all' || type === 'attempt' || type === 'practice') {
        if (state.attempt && !state.attempt.finished && state.attempt.status !== 'completed') {
            const rk = state.attempt.routeKey;
            if (rk) {
                state.deletedAttemptRouteKeys = { ...(state.deletedAttemptRouteKeys || {}), [String(rk)]: Date.now() };
                if (state.attemptsByRouteKey && Object.prototype.hasOwnProperty.call(state.attemptsByRouteKey, rk)) {
                    delete state.attemptsByRouteKey[rk];
                }
            }
            state.attempt = null;
        }
    }
    if (typeof examTab !== 'undefined' && type === 'all') {
        try { examTab.removeItem(TAB_STORAGE_KEY); } catch (_) {}
    }
    if (typeof examLocal !== 'undefined') {
        try {
            if (type === 'all') {
                examLocal.removeItem(STORAGE_KEY);
            }
            examLocal.removeItem('fenupx_saved_study');
            examLocal.removeItem('fenupx_saved_attempt');
            examLocal.removeItem('fenupx_study_progress');
            examLocal.removeItem('fenupx_practice_progress');
            examLocal.removeItem('fenupx_exam_active_question');
            examLocal.removeItem('fenupx_exam_answers');
            examLocal.removeItem('fenupx_exam_scores');
        } catch (_) {}
    }
    saveState();
}

// --- V8.0 LIGHTBOX (GÖRSEL BÜYÜTME) API'LERİ ---
let lightboxTrigger;
export function openLightbox(src, alt = '', caption = '', options = {}) {
    const modalEl = $('exam-lightbox-modal');
    const contentEl = $('exam-lightbox-content');
    const captionEl = $('exam-lightbox-caption');
    if (!modalEl || !contentEl) return;

    lightboxTrigger = options.trigger || document.activeElement;
    contentEl.classList.toggle('lightbox-dark-bg', !!options.darkBg);
    contentEl.innerHTML = `<img src="${esc(src)}" alt="${esc(alt)}" class="exam-lightbox-img">`;
    if (captionEl) {
        captionEl.textContent = caption || alt || '';
        if (options.legend) captionEl.append(options.legend);
    }

    modalEl.classList.remove('is-hidden');
    modalEl.classList.add('is-open', 'active');
    modalEl.style.display = 'flex';
    modalEl.setAttribute('aria-hidden', 'false');
    if (typeof document !== 'undefined') {
        document.body.classList.add('exam-modal-open');
    }

    const btnClose = $('btn-lightbox-close');
    if (btnClose) {
        btnClose.onclick = (e) => {
            e.preventDefault();
            closeLightbox();
        };
        btnClose.focus();
    }
    modalEl.onclick = (e) => {
        if (e.target === modalEl) closeLightbox();
    };
}

export function closeLightbox() {
    const modalEl = $('exam-lightbox-modal');
    if (!modalEl) return;
    modalEl.classList.remove('is-open', 'active');
    modalEl.classList.add('is-hidden');
    modalEl.style.display = 'none';
    modalEl.setAttribute('aria-hidden', 'true');
    if (typeof document !== 'undefined') {
        document.body.classList.remove('exam-modal-open');
        if (lightboxTrigger?.isConnected) lightboxTrigger.focus({ preventScroll: true });
        lightboxTrigger = null;
    }
}

function createDefaultState() {
    return {
        selectedGrade: '7',
        selectedScenario: '2',
        selectedExam: '1',
        secondExamHistory: {},
        secondExamProfileRuns: {},
        history: {},
        attempt: null,
        historicalGrade7Scenario5: null,
        savedStudy: null,
        studyDeletedAt: 0,
        studySuppressedByRemoteDelete: false,
        activeStudyRevision: CONTENT_REVISION,
        studySessionIsFresh: false,
        profileRuns: {},
        currentStep: 'scope', // 'scope' | 'choice' | 'study' | 'practice' | 'eval' | 'summary'
        studyCardIdx: 0,
        studyMode: 'free', // 'free' | 'review'
        studyDepth: 'quick', // 'quick' (Hızlı Tekrar) | 'deep' (Kapsamlı Hazırlık)
        studyModeChosen: false,
        deepOutcomeId: null,
        focusedStudy: null,
        studyOnlyContext: null,
        studyOnlyReturn: null,
        reviewCardIds: [],
        returnToSummary: false,
        reviewingEval: false,
        hasSelectedScope: false,
        studyPlanOpen: typeof window !== 'undefined' && window.innerWidth > 820 && window.innerHeight > 520,
        migrationNotice: null,
        migratedToV6: false
    };
}

let state = createDefaultState();

export function getActiveGrade() {
    const g = String(state.selectedGrade || '7');
    if (g === '5' || g === '6') return g;
    return '7';
}

export function getActiveContentRevision() {
    const g = getActiveGrade();
    if (g === '5') return GRADE5_CONTENT_REVISION;
    if (g === '6') return GRADE6_CONTENT_REVISION;
    return CONTENT_REVISION;
}

function revisionToGrade(rev, fallback = '7') {
    if (rev === GRADE5_CONTENT_REVISION) return '5';
    if (rev === GRADE6_CONTENT_REVISION) return '6';
    if (rev === CONTENT_REVISION || rev === '6.0.0' || rev === '7.0.0') return '7';
    return fallback;
}

const currentProfile = 'oyss';
let currentSolveMode = 'ekranda'; // 'ekranda' | 'kagitta'
let currentTimerEnabled = false;
let examTimerInterval = null;
let setupPracticeNewMode = false;
let activeFrame = null;
let activeAnimationCleanup = null;
let isInitialized = false;

// Güvenli DOM Seçici ve HTML Kaçış Fonksiyonları
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

function mergeNumericMapMax(baseMap, nextMap) {
    const out = {};
    const keys = new Set([...Object.keys(baseMap || {}), ...Object.keys(nextMap || {})]);
    for (const k of keys) {
        const a = Number(baseMap?.[k] || 0);
        const b = Number(nextMap?.[k] || 0);
        out[k] = Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
    }
    return out;
}

function mergeQuestionHistoryMax(baseMap, nextMap) {
    const out = {};
    const keys = new Set([...Object.keys(baseMap || {}), ...Object.keys(nextMap || {})]);
    for (const k of keys) {
        const a = baseMap?.[k];
        const b = nextMap?.[k];
        if (!a && !b) continue;
        if (typeof a === 'number' || typeof b === 'number') {
            out[k] = Math.max(Number(a || 0), Number(b || 0));
            continue;
        }
        out[k] = {
            ...(a || {}),
            ...(b || {}),
            count: Math.max(Number(a?.count || 0), Number(b?.count || 0)),
            last: Math.max(Number(a?.last || 0), Number(b?.last || 0)),
            repeat_key: b?.repeat_key ?? a?.repeat_key ?? null
        };
    }
    return out;
}

function mergeDeletedRouteKeys(baseMap, nextMap) {
    const merged = mergeNumericMapMax(baseMap, nextMap);
    const entries = Object.entries(merged).filter(([, ts]) => ts > 0);
    if (entries.length > 100) {
        entries.sort((a, b) => b[1] - a[1]);
        return Object.fromEntries(entries.slice(0, 100));
    }
    return Object.fromEntries(entries);
}

// Snapshot-wide timestamps are only for navigation. Student edits are merged field by field.
const editBaseline = new Map();
function attemptFields(att) {
    const fields = {};
    const put = (parts,value) => { fields[JSON.stringify(parts)] = value; };
    for (const [id,value] of Object.entries(att?.answers || {})) {
        const legacy = previousAnswer(att,id);
        if (legacy) put(['raw',id],legacy);
    }
    for (const [id,parts] of Object.entries(att?.partAnswers || {}))
        for (const [key,value] of Object.entries(parts || {})) put(['part',id,key],value);
    for (const [id,values] of Object.entries(att?.selectedCriteria || {}))
        for (const criterion of Array.isArray(values) ? values : []) {
            const baseId=String(criterion).replace(/:partial(?::\d+)?$/,'');
            put(['criterion',id,baseId],criterion);
        }
    for (const kind of ['evaluations','evaluatedQuestions','questionStatuses','answerVectors'])
        for (const [id,value] of Object.entries(att?.[kind] || {})) put([kind,id],value);
    return fields;
}
function sameField(a,b) { return JSON.stringify(a) === JSON.stringify(b); }
function rememberAttempt(att) {
    if (att?.routeKey) editBaseline.set(String(att.routeKey), structuredClone(attemptFields(att)));
}
function stampAttemptEdits(att, remote) {
    if (!att?.routeKey) return;
    const before = editBaseline.get(String(att.routeKey));
    const after = attemptFields(att);
    // A newly created/loaded snapshot is a baseline, not an edit to every field.
    if (!before) { rememberAttempt(att); return; }
    const remoteFields = attemptFields(remote);
    const stamps = {...(att.fieldEdits || {})};
    for (const key of new Set([...Object.keys(before),...Object.keys(after)])) {
        if (sameField(before[key],after[key])) continue;
        const now = Math.max(Date.now(), Number(stamps[key]?.ts || 0)+1, Number(remote?.fieldEdits?.[key]?.ts || 0)+1);
        const concurrent = remote && !sameField(remoteFields[key],before[key]) && !sameField(remoteFields[key],after[key]);
        if (concurrent && ['raw','part','criterion','answerVectors'].includes(JSON.parse(key)[0]) && typeof window !== 'undefined' && typeof window.confirm === 'function') {
            if (!window.confirm('Bu cevap başka bir sekmede de değiştirildi. Bu sekmedeki yeni değeri kaydetmek için Tamam, diğer sekmedeki değeri korumak için İptal seçin.')) { stamps[key] = {ts:now,value:remoteFields[key]===undefined?null:remoteFields[key],deleted:remoteFields[key]===undefined}; continue; }
        }
        stamps[key] = {ts:now,value:after[key] === undefined ? null : after[key],deleted:after[key] === undefined};
    }
    att.fieldEdits=stamps;
}
function mergeEditedFields(older,newer,merged) {
    const a = attemptFields(older), b = attemptFields(newer);
    const ae=older.fieldEdits||{}, be=newer.fieldEdits||{};
    const keys=new Set([...Object.keys(a),...Object.keys(b),...Object.keys(ae),...Object.keys(be)]);
    const edits={}, result={};
    for(const key of keys) {
        const x=ae[key], y=be[key];
        // Ignore stale raw stamps if the raw value is an aggregate in both current inputs.
        const [kind,id]=JSON.parse(key);
        if(kind==='raw' && (older.partAnswers?.[id] || newer.partAnswers?.[id]) &&
            a[key]===undefined && b[key]===undefined && !x?.deleted && !y?.deleted) continue;
        const stamp=x&&y ? (Number(y.ts)>=Number(x.ts)?y:x) : y||x;
        if(stamp) { edits[key]=stamp; if(!stamp.deleted)result[key]=stamp.value; }
        else if(Object.prototype.hasOwnProperty.call(b,key))result[key]=b[key];
        else if(Object.prototype.hasOwnProperty.call(a,key))result[key]=a[key];
    }
    // Legacy snapshots without field edits keep their existing semantics. New edits
    // include explicit tombstones so empty values and unchecked criteria survive.
    merged.answers={};merged.partAnswers={};merged.partAnswerAggregates={};merged.legacyPartAnswers={...older.legacyPartAnswers,...newer.legacyPartAnswers};merged.selectedCriteria={};
    for (const kind of ['evaluations','evaluatedQuestions','questionStatuses','answerVectors']) merged[kind]={};
    for(const [key,value] of Object.entries(result)) {
        const [kind,id,sub]=JSON.parse(key);
        if(kind==='raw')merged.answers[id]=value;
        else if(kind==='part') (merged.partAnswers[id]??={})[sub]=value;
        else if(kind==='criterion') (merged.selectedCriteria[id]??=[]).push(value === true ? sub : value);
        else merged[kind][id]=value;
    }
    for(const [id,parts] of Object.entries(merged.partAnswers)) {
        const combined=joinedPartAnswers(parts);
        if (Object.prototype.hasOwnProperty.call(merged.answers,id) && merged.answers[id] !== combined)
            merged.legacyPartAnswers[id]=merged.answers[id];
        merged.answers[id]=combined;
        merged.partAnswerAggregates[id]=combined;
    }
    merged.fieldEdits=edits;
    for (const id of Object.keys(merged.criteriaMap || {})) {
        const criteria=merged.criteriaMap[id];
        if (!Array.isArray(criteria)) continue;
        if (merged.evaluatedQuestions[id] || merged.selectedCriteria[id]?.length) {
            const val=criterionTotal(criteria,merged.selectedCriteria[id]||[]);
            (merged.scores??={})[id]=val;
            const max=Number(merged.questionPoints?.[id]||0);
            if (merged.questionStatuses[id] !== 'partial') merged.questionStatuses[id]=val===max&&max>0?'full':val>0?'partial':'zero';
        }
    }
    return merged;
}

function mergeAttemptsByRouteKey(existingMap, existingTopAttempt, localMap, localTopAttempt, deletedKeys = {}) {
    const merged = {};
    const isDeleted = (att) => Boolean(att?.routeKey && deletedKeys && deletedKeys[String(att.routeKey)]);
    const ingest = (att) => {
        if (!att || !Array.isArray(att.ids) || !att.routeKey || isDeleted(att)) return;
        const rk = String(att.routeKey);
        const prev = merged[rk];
        if (!prev) {
            merged[rk] = att;
            return;
        }
        const prevTs = Number(prev.updatedAt || prev.startedAt || 0);
        const nextTs = Number(att.updatedAt || att.startedAt || 0);
        const newer = nextTs >= prevTs ? att : prev;
        const older = nextTs >= prevTs ? prev : att;
        const oldFinished = older.finished || older.status === 'completed';
        const newFinished = newer.finished || newer.status === 'completed';
        // Never change a finalized attempt from a stale in-progress tab.
        if (oldFinished || newFinished) { merged[rk] = oldFinished ? older : newer; return; }
        merged[rk] = mergeEditedFields(older,newer,{
            ...older,
            ...newer,
            answers: { ...(older.answers || {}), ...(newer.answers || {}) },
            ...(older.partAnswers || newer.partAnswers ? {
                partAnswers: { ...older.partAnswers, ...newer.partAnswers },
                partAnswerAggregates: { ...older.partAnswerAggregates, ...newer.partAnswerAggregates }
            } : {}),
            evaluations: { ...(older.evaluations || {}), ...(newer.evaluations || {}) },
            selectedCriteria: { ...(older.selectedCriteria || {}), ...(newer.selectedCriteria || {}) },
            evaluatedQuestions: { ...(older.evaluatedQuestions || {}), ...(newer.evaluatedQuestions || {}) },
            updatedAt: Math.max(prevTs, nextTs)
        });
    };
    for (const att of Object.values(existingMap || {})) ingest(att);
    ingest(existingTopAttempt);
    for (const att of Object.values(localMap || {})) ingest(att);
    ingest(localTopAttempt);
    const entries = Object.entries(merged);
    if (entries.length > 40) {
        entries.sort((a, b) => Number(b[1]?.updatedAt || b[1]?.startedAt || 0) - Number(a[1]?.updatedAt || a[1]?.startedAt || 0));
        return Object.fromEntries(entries.slice(0, 40));
    }
    return merged;
}


function discardRemotelyDeletedAttempt() {
    const rk = state.attempt?.routeKey;
    if (!rk || !state.deletedAttemptRouteKeys?.[String(rk)]) return false;
    state.attempt = null;
    state.focusedStudy = null;
    state.evalReturn = false;
    state.returnToSummary = false;
    state.reviewingEval = false;
    state.migrationNotice = 'Bu yazılı provası başka bir sekmede silindi. Bu kayıt artık sürdürülemez. Yeni bir prova başlatabilirsin.';
    try { if (typeof examTab !== 'undefined') examTab.setItem(TAB_STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    Promise.resolve().then(() => {
        if (state.attempt || !isExamSceneActive()) return;
        if (['practice','eval','summary'].includes(state.currentStep) && !setupPracticeNewMode) {
            goToStep('choice', { replace: true });
        } else if (state.currentStep === 'choice') {
            renderChoice();
        }
    });
    return true;
}

function syncSharedHistoryOnly() {
    try {
        if (typeof examLocal === 'undefined') return;
        const raw = examLocal.getItem(STORAGE_KEY);
        if (!raw || raw === lastSavedRaw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;
        state.history = mergeQuestionHistoryMax(parsed.history, state.history);
        state.profileRuns = mergeNumericMapMax(parsed.profileRuns, state.profileRuns);
        state.secondExamHistory = mergeQuestionHistoryMax(parsed.secondExamHistory, state.secondExamHistory);
        state.secondExamProfileRuns = mergeNumericMapMax(parsed.secondExamProfileRuns, state.secondExamProfileRuns);
        state.deletedAttemptRouteKeys = mergeDeletedRouteKeys(parsed.deletedAttemptRouteKeys, state.deletedAttemptRouteKeys);
        state.attemptsByRouteKey = mergeAttemptsByRouteKey(parsed.attemptsByRouteKey, parsed.attempt, state.attemptsByRouteKey, state.attempt, state.deletedAttemptRouteKeys);
        discardRemotelyDeletedAttempt();
        if (!state.historicalGrade7Scenario5 && isHistoricalGrade7Scenario5(parsed.historicalGrade7Scenario5) && Array.isArray(parsed.historicalGrade7Scenario5.ids)) {
            state.historicalGrade7Scenario5 = parsed.historicalGrade7Scenario5;
        }
        lastSavedRaw = raw;
    } catch (_) {}
}

// LocalStorage + Sekme-Özgü SessionStorage Güvenli Yükleme ve Sürümlü Veri Adaptasyonu
function loadStateFromStorage() {
    try {
        if (typeof examLocal === 'undefined') return;
        let tabParsed = null;
        try {
            const tabRaw = typeof examTab !== 'undefined' ? examTab.getItem(TAB_STORAGE_KEY) : null;
            if (tabRaw) {
                const candidate = JSON.parse(tabRaw);
                if (candidate && typeof candidate === 'object') tabParsed = candidate;
            }
        } catch (_) {
            tabParsed = null;
        }
        const localRaw = examLocal.getItem(STORAGE_KEY);
        lastSavedRaw = localRaw;
        let localParsed = null;
        if (localRaw) {
            try {
                const candidate = JSON.parse(localRaw);
                if (candidate && typeof candidate === 'object') localParsed = candidate;
            } catch (_) {
                localParsed = null;
            }
        }
        state = createDefaultState();
        const parsed = tabParsed || localParsed;
        if (!parsed) return;
        if (parsed && typeof parsed === 'object') {
            state.selectedGrade = (parsed.selectedGrade === '5' || parsed.selectedGrade === '6') ? parsed.selectedGrade : '7';
            state.selectedScenario = parsed.selectedScenario || '2';
            state.selectedExam = parsed.selectedExam === '2' ? '2' : '1';
            state.secondExamHistory = mergeQuestionHistoryMax(localParsed?.secondExamHistory, parsed.secondExamHistory);
            state.secondExamProfileRuns = mergeNumericMapMax(localParsed?.secondExamProfileRuns, parsed.secondExamProfileRuns);
            const historical = parsed.historicalGrade7Scenario5 || localParsed?.historicalGrade7Scenario5;
            if (isHistoricalGrade7Scenario5(historical) && Array.isArray(historical.ids)) {
                state.historicalGrade7Scenario5 = historical;
            }
            state.history = mergeQuestionHistoryMax(localParsed?.history, parsed.history);
            state.profileRuns = mergeNumericMapMax(localParsed?.profileRuns, parsed.profileRuns);
            state.deletedAttemptRouteKeys = mergeDeletedRouteKeys(localParsed?.deletedAttemptRouteKeys, parsed.deletedAttemptRouteKeys);
            state.attemptsByRouteKey = mergeAttemptsByRouteKey(localParsed?.attemptsByRouteKey, localParsed?.attempt, parsed.attemptsByRouteKey, parsed.attempt, state.deletedAttemptRouteKeys);
            // If examTab.setItem failed after an earlier write, reconcile ONLY for the SAME routeKey using newer updatedAt
            if (tabParsed && localParsed && parsed.attempt?.routeKey) {
                const rk = String(parsed.attempt.routeKey);
                if (state.deletedAttemptRouteKeys[rk]) {
                    parsed.attempt = null;
                } else if (state.attemptsByRouteKey[rk]) {
                    parsed.attempt = state.attemptsByRouteKey[rk];
                }
            } else if (parsed.attempt?.routeKey && state.deletedAttemptRouteKeys[String(parsed.attempt.routeKey)]) {
                parsed.attempt = null;
            }
            state.currentStep = parsed.currentStep || 'scope';
            state.studyCardIdx = typeof parsed.studyCardIdx === 'number' ? parsed.studyCardIdx : 0;
            state.quickOutcome = parsed.quickOutcome || '';
            state.evalReturn = !!parsed.evalReturn;
            state.focusedStudy = parsed.focusedStudy || null;
            state.studyOnlyContext = parsed.studyOnlyContext || null;
            state.studyOnlyReturn = parsed.studyOnlyReturn || null;
            state.studyMode = parsed.studyMode || 'free';
            state.reviewCardIds = Array.isArray(parsed.reviewCardIds) ? parsed.reviewCardIds : [];
            state.returnToSummary = !!parsed.returnToSummary;
            state.reviewingEval = !!parsed.reviewingEval;
            state.hasSelectedScope = !!parsed.hasSelectedScope;
            state.studyPlanOpen = (typeof parsed.studyPlanOpen === 'boolean') ? parsed.studyPlanOpen : (typeof window !== 'undefined' ? window.innerWidth > 820 : true);
            state.activeStudyRevision = parsed.activeStudyRevision || parsed.savedStudy?.contentRevision || CONTENT_REVISION;
            state.studySessionIsFresh = !!parsed.studySessionIsFresh;

            state.studyDeletedAt = Math.max(Number(localParsed?.studyDeletedAt||0),Number(parsed.studyDeletedAt||0));
            state.studySuppressedByRemoteDelete = !!parsed.studySuppressedByRemoteDelete || Boolean(parsed.savedStudy && state.studyDeletedAt > Number(parsed.savedStudy.updatedAt||0));
            if (parsed.savedStudy && (!state.studyDeletedAt || Number(parsed.savedStudy.updatedAt||0)>state.studyDeletedAt) && typeof parsed.savedStudy === 'object' && typeof parsed.savedStudy.cardIdx === 'number') {
                const rev = parsed.savedStudy.contentRevision || CONTENT_REVISION;
                state.savedStudy = {
                    cardIdx: Math.max(0, parsed.savedStudy.cardIdx),
                    totalCards: parsed.savedStudy.totalCards || (rev === '3.0.0' ? 24 : 26),
                    cardId: parsed.savedStudy.cardId || '',
                    scenarioNumber: parsed.savedStudy.scenarioNumber,
                    examNumber: Number(parsed.savedStudy.examNumber) === 2 ? 2 : 1,
                    cardTitle: parsed.savedStudy.cardTitle || '',
                    outcomeId: parsed.savedStudy.outcomeId || '',
                    contentRevision: rev,
                    visitedCards: Array.isArray(parsed.savedStudy.visitedCards) ? parsed.savedStudy.visitedCards : [],
                    depth: parsed.savedStudy.depth === 'deep' ? 'deep' : 'quick',
                    anchor: parsed.savedStudy.anchor || null,
                    updatedAt: parsed.savedStudy.updatedAt || parsed.savedStudy.timestamp || 0
                };
            } else if (!state.studyDeletedAt && !parsed.studyOnlyContext && parsed.studyMode !== 'review' && !parsed.evalReturn && ((typeof parsed.studyCardIdx === 'number' && parsed.studyCardIdx > 0) || parsed.currentStep === 'study')) {
                const rev = parsed.studyRevision || parsed.attempt?.contentRevision || CONTENT_REVISION;
                state.savedStudy = {
                    cardIdx: Math.max(0, typeof parsed.studyCardIdx === 'number' ? parsed.studyCardIdx : 0),
                    totalCards: rev === '3.0.0' ? 24 : 26,
                    cardId: '',
                    cardTitle: '',
                    outcomeId: '',
                    contentRevision: rev,
                    visitedCards: Array.isArray(parsed.attempt?.visitedCards) ? [...parsed.attempt.visitedCards] : [],
                    updatedAt: 0
                };
            }

            if (state.savedStudy && state.studyDeletedAt && Number(state.savedStudy.updatedAt||0)<=state.studyDeletedAt) state.savedStudy=null;
            if (parsed.attempt && Array.isArray(parsed.attempt.ids)) {
                state.attempt = {
                    grade: parsed.attempt.grade,
                    scenarioId: parsed.attempt.scenarioId,
                    scenarioNumber: parsed.attempt.scenarioNumber,
                    examNumber: Number(parsed.attempt.examNumber) === 2 ? 2 : 1,
                    questionStatuses: parsed.attempt.questionStatuses || {},
                    contentRevision: parsed.attempt.contentRevision || '1',
                    rubricRevision: parsed.attempt.rubricRevision || '1',
                    oyssVersion: parsed.attempt.oyssVersion,
                    questionSnapshot: parsed.attempt.questionSnapshot,
                    timerEnabled: parsed.attempt.timerEnabled,
                    timerRemainingSec: parsed.attempt.timerRemainingSec,
                    timerExpiredPromptShown: parsed.attempt.timerExpiredPromptShown,
                    questionPoolVersion: parsed.attempt.questionPoolVersion,
                    visualDraftVersion: parsed.attempt.visualDraftVersion,
                    routeKey: parsed.attempt.routeKey || crypto.randomUUID(),
                    version: parsed.attempt.version || 2,
                    scoringVersion: parsed.attempt.scoringVersion || 2,
                    evaluationVersion: parsed.attempt.evaluationVersion || 1,
                    ids: parsed.attempt.ids,
                    questionPoints: parsed.attempt.questionPoints || {},
                    totalPoints: parsed.attempt.totalPoints || 100,
                    profile: parsed.attempt.profile || 'dengeli',
                    repeats: parsed.attempt.repeats || 0,
                    solveMode: parsed.attempt.solveMode || 'ekranda',
                    activeQuestionIndex: parsed.attempt.activeQuestionIndex || 0,
                    evalQuestionIndex: parsed.attempt.evalQuestionIndex || 0,
                    answers: parsed.attempt.answers || {},
                    fieldEdits: parsed.attempt.fieldEdits || {},
                    ...(parsed.attempt.partAnswers ? { partAnswers: parsed.attempt.partAnswers } : {}),
                    ...(parsed.attempt.partAnswerAggregates ? { partAnswerAggregates: parsed.attempt.partAnswerAggregates } : {}),
                    ...(parsed.attempt.legacyPartAnswers ? { legacyPartAnswers: parsed.attempt.legacyPartAnswers } : {}),
                    ...(parsed.attempt.answerVectors ? {answerVectors: parsed.attempt.answerVectors} : {}),
                    evaluations: parsed.attempt.evaluations || {},
                    revealed: parsed.attempt.revealed || {},
                    criteriaMap: parsed.attempt.criteriaMap || null,
                    selectedCriteria: parsed.attempt.selectedCriteria || {},
                    evaluatedQuestions: parsed.attempt.evaluatedQuestions || {},
                    score: typeof parsed.attempt.score === 'number' ? parsed.attempt.score : undefined,
                    finished: !!parsed.attempt.finished,
                    status: parsed.attempt.status || (parsed.attempt.finished ? 'completed' : 'in_progress'),
                    visitedCards: Array.isArray(parsed.attempt.visitedCards) ? parsed.attempt.visitedCards : [],
                    updatedAt: parsed.attempt.updatedAt || parsed.attempt.startedAt || parsed.attempt.timestamp || 0,
                    startedAt: parsed.attempt.startedAt || parsed.attempt.timestamp || 0
                };

                // Eski 'scores' yapısını yeni 3-seçenekli öz değerlendirmeye uyarla
                if (parsed.attempt.scores && (!parsed.attempt.evaluations || Object.keys(parsed.attempt.evaluations).length === 0)) {
                    state.attempt.ids.forEach(qid => {
                        let totalQScore = 0;
                        let maxQScore = 0;
                        Object.keys(parsed.attempt.scores).forEach(k => {
                            if (k.startsWith(qid + '|')) {
                                totalQScore += Number(parsed.attempt.scores[k] || 0);
                                maxQScore += 10;
                            }
                        });
                        if (maxQScore > 0) {
                            if (totalQScore >= 8) state.attempt.evaluations[qid] = 'tam';
                            else if (totalQScore >= 4) state.attempt.evaluations[qid] = 'kismen';
                            else state.attempt.evaluations[qid] = 'yapamadim';
                        }
                    });
                }
            }

            rememberAttempt(state.attempt);
            // Idempotent Migration for Legacy Content (V1 / V2 / V3 -> V6)
            state.migratedToV6 = !!parsed.migratedToV6;
            if (!parsed.migratedToV6) {
                let hadUnfinishedLegacy = false;

                // Unfinished study with old content revision
                if (state.savedStudy && state.savedStudy.contentRevision && !CONTENT_PATHS[state.savedStudy.contentRevision]) {
                    hadUnfinishedLegacy = true;
                    state.savedStudy = null;
                }

                // Attempt with old content revision
                if (state.attempt && state.attempt.contentRevision && !CONTENT_PATHS[state.attempt.contentRevision]) {
                    const isFinished = state.attempt.finished || state.attempt.status === 'completed';
                    if (!isFinished) {
                        hadUnfinishedLegacy = true;
                        state.attempt = null;
                    } else {
                        // Finished legacy attempt: preserve as read-only summary archive
                        state.attempt.isArchivedLegacy = true;
                        state.attempt.contentRevision = CONTENT_REVISION;
                    }
                }

                if (hadUnfinishedLegacy) {
                    state.migrationNotice = 'İçerikler yenilendi. Yeni bir çalışma başlatabilirsin.';
                    if (['study', 'practice', 'eval'].includes(state.currentStep)) {
                        state.currentStep = 'choice';
                    }
                }
                state.migratedToV6 = true;
                saveState();
            }
        }
    } catch (e) {
        storageOK = false;
    }
}

function renderOwnerNotice() {
    const note = $('exam-owner-note');
    if (!note) return;
    const scope = identity();
    note.hidden = scope.kind === 'member';
    note.textContent = scope.kind === 'guest'
        ? 'Misafir çalışmaları bu oturumda açılır. Yenileme veya hesap değişiminden sonra görünmeyebilir. Eski kayıtlar silinmez.'
        : 'Kayıtları açmak için giriş yapın veya Misafir olarak devam et seçeneğini kullanın. Sahibi doğrulanamayan kayıtlar korunur.';
}
loadStateFromStorage();
renderOwnerNotice();
onIdentityChange((next, previous) => {
    const scene = document.getElementById('scene-yazili');
    // The public scenario landing page can prepare a scope before a guest chooses
    // an identity. Keep only that verified, record-free scope when creating the
    // new guest session; never carry attempts, history, answers, or a route key.
    let requestedScope = null;
    if (next.kind === 'guest' && !previous.owner &&
        scene && !scene.classList.contains('is-hidden') &&
        state.currentStep === 'choice' && state.hasSelectedScope &&
        loadedRevision === getActiveContentRevision()) {
        const grade = getActiveGrade();
        const exam = getActiveExamNumber();
        const scenario = getActiveScenarioNumber();
        const scenarios = exam === 2 ? DATA?.secondExam?.scenarios : DATA?.scenarios;
        if (Array.isArray(scenarios) &&
            scenarios.some(item => Number(item.scenario) === scenario)) {
            requestedScope = { selectedGrade: grade, selectedExam: String(exam), selectedScenario: String(scenario) };
        }
    }
    renderOwnerNotice();
    closePrintPreview();
    stopExamCountdown(true);
    stopAnimation();
    state = createDefaultState();
    lastSavedRaw = null;
    storageOK = true;
    loadStateFromStorage();
    renderStorageStatus();
    examOpenToken++;
    examRetryToken++;
    activeDataRequest = null;
    examLoadRetryInFlight = false;
    for (const id of ['practice-single-question-container','eval-single-question-container','exam-print-sheet']) {
        document.getElementById(id)?.replaceChildren();
    }
    if (scene && !scene.classList.contains('is-hidden')) {
        if (requestedScope) {
            Object.assign(state, requestedScope);
            state.hasSelectedScope = true;
            syncScenarioData();
            goToStep('choice', {replace:true});
        } else {
            goToStep('scope', {replace:true});
        }
    }
});

function renderStorageStatus() {
    const note = $('exam-storage-note');
    if (!note) return;
    if (!identity().owner) {
        // A deliberately unselected identity is not a browser storage failure.
        note.hidden = true;
        note.textContent = '';
        return;
    }
    note.hidden = storageOK;
    note.textContent = storageOK
        ? 'Cevaplar ve soru geçmişi yalnızca bu cihazda/tarayıcıda saklanır. Silinebilir; başka hesaba aktarılmaz.'
        : 'Bu tarayıcıda kayıt yapılamıyor. Sayfa kapanınca çalışma korunmaz.';
}

function saveState() {
    if (!identity().owner) {
        // Do not write into any previous identity; return false so no caller can
        // claim this pre-selection state has been durably saved.
        storageOK = false;
        renderStorageStatus();
        return false;
    }
    let serialized = '';
    try {
        serialized = JSON.stringify(state);
    } catch (_) {
        storageOK = false;
        renderStorageStatus();
        return false;
    }
    try {
        if (typeof examTab !== 'undefined') {
            examTab.setItem(TAB_STORAGE_KEY, serialized);
        }
    } catch (_) {
        // examTab kısıtlı/dolu olsa bile kalıcı examLocal kaydı devam eder
    }
    try {
        let existing = null;
        try {
            const existingRaw = examLocal.getItem(STORAGE_KEY);
            if (existingRaw) {
                const parsedExisting = JSON.parse(existingRaw);
                if (parsedExisting && typeof parsedExisting === 'object') existing = parsedExisting;
            }
        } catch (_) {}

        const remote = state.attempt?.routeKey && (existing?.attemptsByRouteKey?.[state.attempt.routeKey] || (existing?.attempt?.routeKey === state.attempt.routeKey ? existing.attempt : null));
        stampAttemptEdits(state.attempt,remote);
        const mergedHistory = mergeQuestionHistoryMax(existing?.history, state.history);
        const mergedProfileRuns = mergeNumericMapMax(existing?.profileRuns, state.profileRuns);
        const mergedSecondHistory = mergeQuestionHistoryMax(existing?.secondExamHistory, state.secondExamHistory);
        const mergedSecondProfileRuns = mergeNumericMapMax(existing?.secondExamProfileRuns, state.secondExamProfileRuns);
        const mergedDeleted = mergeDeletedRouteKeys(existing?.deletedAttemptRouteKeys, state.deletedAttemptRouteKeys);
        const mergedAttempts = mergeAttemptsByRouteKey(existing?.attemptsByRouteKey, existing?.attempt, state.attemptsByRouteKey, state.attempt, mergedDeleted);

        // Keep in-memory monotonic counters, tombstones & durable attempts map up to date
        state.history = mergedHistory;
        state.profileRuns = mergedProfileRuns;
        state.secondExamHistory = mergedSecondHistory;
        state.secondExamProfileRuns = mergedSecondProfileRuns;
        state.deletedAttemptRouteKeys = mergedDeleted;
        state.attemptsByRouteKey = mergedAttempts;
        discardRemotelyDeletedAttempt();
        if (state.attempt?.routeKey && mergedAttempts[state.attempt.routeKey]) {
            Object.assign(state.attempt,mergedAttempts[state.attempt.routeKey]);
            rememberAttempt(state.attempt);
        }

        // Top-level legacy attempt points to whichever non-deleted attempt is more recent
        const exAtt = (existing?.attempt && !(existing.attempt.routeKey && mergedDeleted[String(existing.attempt.routeKey)])) ? existing.attempt : null;
        const locAtt = (state.attempt && !(state.attempt.routeKey && mergedDeleted[String(state.attempt.routeKey)])) ? state.attempt : null;
        const exAttTs = Number(exAtt?.updatedAt || exAtt?.startedAt || 0);
        const locAttTs = Number(locAtt?.updatedAt || locAtt?.startedAt || 0);
        const topCandidate = (exAtt && !locAtt) ? exAtt : ((exAtt && locAtt && exAttTs > locAttTs) ? exAtt : locAtt);
        const durableTopAttempt = topCandidate?.routeKey ? mergedAttempts[topCandidate.routeKey] || topCandidate : topCandidate;

        state.studyDeletedAt = Math.max(Number(existing?.studyDeletedAt||0),Number(state.studyDeletedAt||0));
        if (state.savedStudy && state.studyDeletedAt && Number(state.savedStudy.updatedAt||0)<=state.studyDeletedAt) {state.savedStudy=null;state.studySuppressedByRemoteDelete=true;}
        const remoteStudy=existing?.savedStudy && (!state.studyDeletedAt || Number(existing.savedStudy.updatedAt||0)>state.studyDeletedAt) ? existing.savedStudy : null;
        const exStudyTs = Number(remoteStudy?.updatedAt || 0);
        const locStudyTs = Number(state.savedStudy?.updatedAt || 0);
        const durableSavedStudy = (remoteStudy && !state.savedStudy)
            ? remoteStudy
            : ((remoteStudy && state.savedStudy && exStudyTs > locStudyTs) ? remoteStudy : state.savedStudy);

        const toStore = {
            ...state,
            attempt: durableTopAttempt,
            savedStudy: durableSavedStudy,
            attemptsByRouteKey: mergedAttempts,
            deletedAttemptRouteKeys: mergedDeleted,
            history: mergedHistory,
            profileRuns: mergedProfileRuns,
            secondExamHistory: mergedSecondHistory,
            secondExamProfileRuns: mergedSecondProfileRuns,
            historicalGrade7Scenario5: state.historicalGrade7Scenario5 || existing?.historicalGrade7Scenario5 || null
        };
        const mergedSerialized = JSON.stringify(toStore);
        examLocal.setItem(STORAGE_KEY, mergedSerialized);
        lastSavedRaw = mergedSerialized;
        try { if (typeof examTab !== 'undefined') examTab.setItem(TAB_STORAGE_KEY,JSON.stringify(state)); } catch (_) {}
        storageOK = true;
    } catch (e) {
        storageOK = false;
    }
    renderStorageStatus();
    return storageOK;
}

function stopAnimation() {
    if (activeFrame !== null) {
        cancelAnimationFrame(activeFrame);
        activeFrame = null;
    }
    if (typeof activeAnimationCleanup === 'function') {
        activeAnimationCleanup();
        activeAnimationCleanup = null;
    }
}

// Görsel SVG Oku Üretici
const defs = `<defs><marker id="teal" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#087f82"/></marker><marker id="amber" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#c7781e"/></marker></defs>`;
function arrow(x, y, x2, y2, color) {
    return `<path d="M${x} ${y}L${x2} ${y2}" fill="none" stroke="${color}" stroke-width="5" marker-end="url(#${color === '#087f82' ? 'teal' : 'amber'})"/>`;
}

function sourcesHtml(refs) {
    if (!refs || !DATA || !DATA.sources) return '';
    return refs.map(id => {
        const s = DATA.sources.find(src => src.id === id);
        return s ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(id)}</a>` : '';
    }).filter(Boolean).join(' ');
}

function cardTableHtml(table) {
    return `<div class="exam-tablewrap"><table class="exam-table"><caption>${esc(table.caption)}</caption><thead><tr>${table.headers.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// Tek kaynak kataloğu; fotoğraf ve illüstrasyon ayrımı korunur.
function visualCreditHtml(visual) {
    if (!visual || !DATA?.visualCredits) return '';
    const credits = [];
    if (visual.kind === 'gallery' && Array.isArray(visual.items)) {
        for (const item of visual.items) {
            const cr = DATA.visualCredits[item.credit_ref] || Object.values(DATA.visualCredits).find(c => item.asset === 'assets/' + c.asset);
            if (cr && !credits.some(x => x.asset === cr.asset)) credits.push(cr);
        }
    } else if (visual.asset) {
        const cr = DATA.visualCredits[visual.credit_ref] || Object.values(DATA.visualCredits).find(c => visual.asset === 'assets/' + c.asset);
        if (cr) credits.push(cr);
    }
    if (credits.length === 0) return '';
    const natureMap = {
        photograph: 'Fotoğraf',
        observational_image: 'Gözlem görüntüsü',
        ai_generated_educational_illustration: 'Ders illüstrasyonu (ImageGen)',
        ai_generated_illustration: 'Ders illüstrasyonu'
    };
    const content = credits.map(credit => {
        const nature = natureMap[credit.nature] || 'Görsel';
        const source = /^https?:\/\//.test(credit.source || '')
            ? `<a href="${esc(credit.source)}" target="_blank" rel="noopener noreferrer">Özgün kaynak</a>`
            : esc(credit.source);
        return `<p><strong>${esc(credit.description || credit.asset)}:</strong> ${esc(nature)} · ${esc(credit.credit)} (${source})</p>`;
    }).join('');
    return `<details class="exam-visual-credit"><summary>Görsel kaynakları</summary>${content}</details>`;
}

function questionZoomButton(src, alt = '', caption = '', label = 'Görseli büyüt') {
    return `<div class="exam-question-zoom-row"><button type="button" class="exam-question-zoom" aria-label="${esc(label)}" aria-haspopup="dialog"
        data-lightbox-src="${src}" data-lightbox-alt="${esc(alt)}" data-lightbox-caption="${esc(caption)}">
        <i class="fas fa-search-plus" aria-hidden="true"></i><span class="exam-question-zoom-text" aria-hidden="true">Büyüt</span></button></div>`;
}

// Only a complete, ordered a)/b) sequence represents question parts.
// Parenthetical references and quoted source material are kept in the stem.
export function splitOyssStem(stem) {
    const text = String(stem ?? '').trim();
    const markers = [];
    let quote = '';
    let depth = 0;

    for (let index = 0; index < text.length; index++) {
        const char = text[index];
        if (quote) {
            if (char === quote) quote = '';
            continue;
        }
        const previous = text[index - 1] || '';
        const boundary = index === 0 || /\s/.test(previous);
        if (char === '“' || char === '«' || char === '"' || (boundary && (char === '‘' || char === "'"))) {
            quote = { '“': '”', '«': '»', '‘': '’' }[char] || char;
        } else if (char === '(' || char === '[' || char === '{') {
            depth++;
        } else if (char === ')' || char === ']' || char === '}') {
            depth = Math.max(0, depth - 1);
        } else if (!depth && boundary && /[a-d]/i.test(char) &&
                   text[index + 1] === ')' && /\s/.test(text[index + 2] || '')) {
            const before = text.slice(0, index);
            const lineStart = !before.slice(before.lastIndexOf('\n') + 1).trim();
            const sentenceEnd = /[.!?:;…]["'’”»\)\]\}]*$/.test(before.trimEnd());
            if (lineStart || sentenceEnd) {
                markers.push({ index, letter: char.toLowerCase() });
            }
        }
    }

    if (markers.length < 2 || markers.some(({ letter }, index) => letter !== 'abcd'[index])) {
        return { intro: text, parts: [] };
    }
    const parts = markers.map(({ index }, position) =>
        text.slice(index, markers[position + 1]?.index).trim());
    if (parts.some(part => part.length <= 2)) return { intro: text, parts: [] };
    return { intro: text.slice(0, markers[0].index).trim(), parts };
}

export function getOyssPartSampleAnswers(question) {
    const prompts = splitOyssStem(question?.stem).parts;
    if (!prompts.length) return null;
    const answer = splitOyssStem(getQuestionSampleAnswer(question));
    if (answer.intro || answer.parts.length !== prompts.length) return null;
    return answer.parts.map(part => part.slice(2).trim());
}

function oyssQuestionFlow(stem, renderText, materials) {
    const { intro, parts } = splitOyssStem(stem);
    return [
        ...(intro ? [renderText(intro, 'intro')] : []),
        ...materials,
        ...parts.map((part, index) => renderText(part, 'part', index))
    ];
}

function oyssQuestionHtml(stem, table, visual, print = false, equivalentData = false, renderPart = null, promptPrefix = "") {
    if (equivalentData && table && visual) {
        table = print
            ? `<div class="oyss-graph-data-print">${table}</div>`
            : `<details class="oyss-graph-data"><summary>Grafik verilerini tablo olarak göster</summary>${table}</details>`;
        visual += table;
        table = '';
        return `<div class="oyss-graph-flow">${oyssQuestionHtml(stem, table, visual, print, false, renderPart, promptPrefix)}</div>`;
    }
    const textClass = print ? 'print-q-stem' : 'exam-body-p';
    const parts = oyssQuestionFlow(stem,
        (text, type, index) => {
            const prompt = `<p class="${textClass} oyss-stem-${type}"${type === 'part' && renderPart ? ` id="oyss-part-prompt-${print ? 'print-' + esc(promptPrefix) + '-' : ''}${index}"` : ''}>${esc(text)}</p>`;
            return type === 'part' && renderPart ? renderPart(prompt, text, index) : prompt;
        },
        table || visual ? [`<div class="oyss-question-materials">${table}${visual}</div>`] : []);
    return `<div class="oyss-question-flow">${parts.join('')}</div>`;
}

// Space follows the task in the prompt, without consulting the answer key.
const OYSS_EXPLICIT_SPACE = Object.freeze({
    'FB611-C-H01-D3': {0: {rows: 5}},
    'FB635-A-H02-D1': {1: {rows: 4}},
    'FB715-V8-H02': {0: {rows: 4}},
    'FB731-V1-M01-D3': {0: {rows: 5}}
});
function oyssAnswerSpace(part, question = null, partIndex = -1) {
    const specified = question?.answer_space?.[partIndex] || OYSS_EXPLICIT_SPACE[question?.id]?.[partIndex];
    if (specified) {
        const drawing = !!specified.drawing;
        return {rows: Math.max(0, Math.min(8, Number(specified.rows) || 0)), drawing,
            drawingHeight: drawing ? Math.max(70, Math.min(130, Number(specified.drawingHeight) || 90)) : 0,
            text: drawing ? !!specified.text : true};
    }
    const prompt = part.toLocaleLowerCase('tr');
    if (/çiziniz|çizerek|bir okla göster|tabloyu (?:oluştur|tamamla)|şema çiz|grafi(?:ği|k) çiz|dallanan model|oklar.*göster/.test(prompt)) {
        const text = /yazınız|belirtiniz|açıklayınız|gerekçelendiriniz|adlandırınız|tarif|betimle|sözle|sözcükle|metin/.test(prompt);
        return { rows: text ? 3 : 0, drawing: true, drawingHeight: 90, text };
    }
    if (/karşılaştır|gerekçe|neden|açıkla|değerlendir|kanıt|yorumla|işlem|ayrı ayrı|her üç|her dört|düzelt|sırasına göre numara/.test(prompt)) {
        return { rows: prompt.length > 170 ? 4 : 3, drawing: false };
    }
    return { rows: 2, drawing: false };
}

function joinedPartAnswers(fields) {
    return 'abcd'.split('').filter(key => fields?.[key]?.trim())
        .map(key => `${key}) ${fields[key]}`).join('\n');
}

function previousAnswer(attempt, id) {
    const raw = attempt?.answers?.[id] || '';
    const fields = attempt?.partAnswers?.[id];
    if (attempt?.legacyPartAnswers?.[id]) return attempt.legacyPartAnswers[id];
    if (fields && (attempt?.partAnswerAggregates?.[id] === raw || joinedPartAnswers(fields) === raw)) return '';
    // Modern multipart records created by the previous engine could retain a stale generated a/b aggregate.
    // It is never scored as an additional answer once actual part inputs are available.
    if (fields && attempt?.questionSnapshot && /^[a-d]\)\s/.test(raw) && attempt?.fieldEdits &&
        Object.keys(attempt.fieldEdits).some(key => {try {const [kind,q]=JSON.parse(key);return kind==='part'&&q===id;}catch{return false;}})) return '';
    return raw;
}

function displayedAnswer(attempt, id) {
    const prior = previousAnswer(attempt, id);
    const parts = joinedPartAnswers(attempt?.partAnswers?.[id]);
    return prior && parts ? `Önceki toplu cevap:
${prior}

${parts}` : prior || parts;
}

function writePracticeAnswer(attempt, id, input) {
    const key = input.dataset.oyssAnswerPart;
    if (!key) {
        attempt.answers[id] = input.value;
        return;
    }
    const fields = attempt.partAnswers?.[id] || {};
    const keepRaw = previousAnswer(attempt, id);
    const next = { ...fields, [key]: input.value };
    attempt.partAnswers = { ...attempt.partAnswers, [id]: next };
    // An aggregate for earlier versions is safe only when there is no older raw answer.
    if (keepRaw) attempt.legacyPartAnswers = { ...attempt.legacyPartAnswers, [id]: keepRaw };
    const joined = joinedPartAnswers(next);
    attempt.answers[id] = joined;
    attempt.partAnswerAggregates = { ...attempt.partAnswerAggregates, [id]: joined };
}

function partAnswerHtml(question, attempt, controls) {
    const parts = splitOyssStem(question.stem).parts;
    if (!parts.length) return null;
    const vectorIndex = controls ? parts.findIndex(part => /kareli zeminde|bir okla göster/i.test(part)) : -1;
    return (prompt, text, index) => {
        const marker = text.slice(0, 2);
        const key = marker[0].toLowerCase();
        const value = attempt.partAnswers?.[question.id]?.[key] || '';
        const { rows } = oyssAnswerSpace(text, question, index);
        return `<section class="oyss-part-response" data-part="${key}">
            ${prompt}
            ${index === (vectorIndex < 0 ? parts.length - 1 : vectorIndex) ? controls : ''}
            <label for="practice-answer-${key}" class="oyss-part-answer-label">${esc(marker)} Cevabın</label>
            <textarea id="practice-answer-${key}" class="exam-textarea oyss-part-textarea" data-oyss-answer-part="${key}"
                aria-describedby="oyss-part-prompt-${index}" rows="${Math.max(2, rows)}">${esc(value)}</textarea>
        </section>`;
    };
}

export function questionVisualHtml(q, options = {}) {
    if (!q || !q.visual) return '';
    const v = q.visual;
    const isPrint = !!options.forPrint;
    const showCredit = !!options.showCredit;
    const isWhiteBg = v.print_background === 'white';
    const boxClass = (isPrint ? 'print-qimage' : 'exam-qimage-box') + (isWhiteBg ? ' print-bg-white' : '');
    const imgClass = isPrint ? '' : 'exam-qimage';
    const qBase = q.assetBase || ASSET_BASE;

    if (v.kind === 'gallery' && Array.isArray(v.items) && v.items.length > 0) {
        const galleryClass = isPrint ? 'print-qgallery' : 'exam-qgallery';
        return `
            <div class="${boxClass} exam-qgallery-box">
                <div class="${galleryClass}">
                    ${v.items.map((it, index) => {
                        const itSrc = esc(qBase + it.asset + '?v=' + CONTENT_V6_VERSION);
                        return `
                        <figure>
                            <img class="${imgClass}" src="${itSrc}" alt="${esc(it.alt || it.label || '')}" ${!isPrint ? `data-lightbox-src="${itSrc}" data-lightbox-alt="${esc(it.alt || it.label || '')}" data-lightbox-caption="${esc(it.label || '')}"` : ''}>
                            <figcaption>${esc(it.label || '')}</figcaption>
                            ${!isPrint ? questionZoomButton(itSrc, it.alt || it.label, it.label, `Görsel ${index + 1} büyüt`) : ''}
                        </figure>
                    `;}).join('')}
                </div>
                ${(!isPrint && showCredit) ? visualCreditHtml(v) : ''}
            </div>
        `;
    }

    if (v.kind === 'html_card' && v.html_card) {
        const isG5ScreenCard = !isPrint && String(q?.grade || (q?.outcome_id?.startsWith('FB.5.') ? '5' : '')) === '5';
        return `
            <div class="${boxClass} exam-qcard-box"${isG5ScreenCard ? ' style="background:transparent;border:none;box-shadow:none;padding:0;"' : ''}>
                ${v.title ? `<div class="exam-qcard-title">${esc(v.title)}</div>` : ''}
                <div class="exam-qcard-body"${isG5ScreenCard ? ' style="width:100%;"' : ''}>${v.html_card}</div>
            </div>
        `;
    }

    if (v.asset) {
        if (isPrint && v.print_alt_pending && !v.print_asset) return '';
        const chosenAsset = (isPrint && v.print_asset) ? v.print_asset : v.asset;
        const assetSrc = esc(qBase + chosenAsset + '?v=' + CONTENT_V6_VERSION);
        const profAsset = (isPrint && v.profile_print_asset) ? v.profile_print_asset : v.profile_asset;
        const profSrc = profAsset ? esc(qBase + profAsset + '?v=' + CONTENT_V6_VERSION) : '';
        return `
            <div class="${boxClass}">
                ${!isPrint ? questionZoomButton(assetSrc, v.alt, v.caption) : ''}
                <figure class="${v.theme === 'dark' ? 'diagram dark-theme' : ''}"${profSrc ? ' style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;"' : ''}>
                    <img class="${imgClass}" src="${assetSrc}" alt="${esc(v.alt || '')}" ${!isPrint ? `data-lightbox-src="${assetSrc}" data-lightbox-alt="${esc(v.alt || '')}" data-lightbox-caption="${esc(v.caption || '')}"` : ''}>
                    ${profSrc ? `<img class="${imgClass}" src="${profSrc}" alt="Nötr yüzey yan kesiti" style="max-width:165px;">` : ''}
                    ${v.caption ? `<figcaption class="exam-caption">${esc(v.caption)}</figcaption>` : ''}
                </figure>
                ${v.html_card ? `<div class="exam-qcard-body" style="margin-top:8px;">${v.html_card}</div>` : ''}
                ${(!isPrint && showCredit) ? visualCreditHtml(v) : ''}
            </div>
        `;
    }

    return '';
}

// --- 5'İN KATLARIYLA 100 PUAN DAĞITIMI VE ÖLÇÜT TEMELLİ DEĞERLENDİRME YAPILANDIRMASI ---
export const SCORING_POLICY = {
    version: 3,
    evaluationVersion: 2,
    targetTotal: 100,
    allowedPoints: [10, 15, 20],
    partialScoreMap: {
        10: 5,
        15: 10,
        20: 10
    }
};

/**
 * Bir sorunun rubrik ölçütlerine soru hedef puanını (10, 15, 20 vb.) deterministik olarak dağıtır.
 * Kural 1: V6 hazır rubric_point_examples varsa doğrudan kullanılır.
 * Kural 2: Mümkün olduğunda (targetPoint >= n * 5 ve targetPoint % 5 === 0) 5'in katları pozitif tamsayılar kullanılır.
 * Kural 3: Diğer durumlarda Hamilton (Largest Remainder) yöntemiyle pozitif tam sayılar (min 1) üretilir.
 * Kural 4: Bütün ölçüt puanları pozitif tamsayıdır ve toplamları TAM targetPoint'e eşittir.
 */
export function distributeCriteriaPoints(rubrics, targetPoint, question = null) {
    if (!Array.isArray(rubrics) || rubrics.length === 0) return [];
    const n = rubrics.length;
    const pt = Number(targetPoint);

    // V6 Hazır Onaylı Dağıtım Haritası: rubric_point_examples varsa doğrudan kullan
    if (question?.rubric_point_examples?.[String(pt)]) {
        const preAlloc = question.rubric_point_examples[String(pt)];
        const mapped = rubrics.map(r => ({
            id: r.id,
            text: r.text,
            return_card_ids: Array.isArray(r.return_card_ids) ? [...r.return_card_ids] : [],
            points: typeof preAlloc[r.id] === 'number' ? preAlloc[r.id] : (r.points || 1)
        }));
        const sum = mapped.reduce((s, c) => s + c.points, 0);
        if (sum === pt && mapped.every(c => Number.isInteger(c.points) && c.points > 0)) {
            return mapped;
        }
    }

    // 1. Mümkün olduğunda 5'in katlarıyla dağıtım:
    if (pt % 5 === 0 && pt >= n * 5) {
        const units = pt / 5;
        const weights = rubrics.map((r, i) => ({ id: r.id, weight: r.weight || r.points || 1, origIdx: i }));
        const totalW = weights.reduce((s, w) => s + w.weight, 0);
        let unitAlloc = weights.map(() => 1);
        let remainingUnits = units - n;
        const remainders = weights.map((w, i) => {
            const exact = (w.weight / totalW) * units;
            return { idx: i, frac: exact - Math.floor(exact), id: w.id };
        });
        remainders.sort((a, b) => b.frac - a.frac || a.idx - b.idx);
        for (let i = 0; i < remainingUnits; i++) {
            unitAlloc[remainders[i % n].idx]++;
        }
        return rubrics.map((r, i) => ({
            id: r.id,
            text: r.text,
            return_card_ids: Array.isArray(r.return_card_ids) ? [...r.return_card_ids] : [],
            points: unitAlloc[i] * 5
        }));
    }

    // 2. 5'in katlarıyla dağıtılamıyorsa: Deterministik Hamilton (Largest Remainder) Pozitif Tamsayı Dağıtımı
    const weights = rubrics.map((r, i) => ({ id: r.id, weight: r.weight || r.points || 1, origIdx: i }));
    const totalW = weights.reduce((s, w) => s + w.weight, 0);
    const shares = weights.map((w, i) => {
        const exact = (w.weight / totalW) * pt;
        const base = Math.floor(exact);
        return { idx: i, base: base >= 1 ? base : 1, frac: exact - base, id: w.id };
    });
    const sumBase = shares.reduce((s, x) => s + x.base, 0);
    let diff = pt - sumBase;
    let alloc = shares.map(x => x.base);
    shares.sort((a, b) => b.frac - a.frac || a.idx - b.idx);
    if (diff > 0) {
        for (let i = 0; i < diff; i++) {
            alloc[shares[i % n].idx]++;
        }
    } else if (diff < 0) {
        for (let i = shares.length - 1; i >= 0 && diff < 0; i--) {
            const idx = shares[i].idx;
            if (alloc[idx] > 1) {
                alloc[idx]--;
                diff++;
            }
        }
    }
    return rubrics.map((r, i) => ({
        id: r.id,
        text: r.text,
        return_card_ids: Array.isArray(r.return_card_ids) ? [...r.return_card_ids] : [],
        points: alloc[i]
    }));
}

function getAttemptQuestions(attempt) {
    if (Array.isArray(attempt?.questionSnapshot)) return attempt.questionSnapshot;
    const all = DATA?.allQuestions || QUESTIONS;
    return (attempt?.ids || []).map(id => all.find(q => q.id === id)).filter(Boolean);
}

function isHistoricalGrade7Scenario5(attempt) {
    return Number(attempt?.scenarioNumber) === 5 && Number(attempt?.examNumber || 1) === 1 &&
        String(attempt.grade || revisionToGrade(attempt.contentRevision, '7')) === '7';
}

function resumeAttemptScope(attempt) {
    if (!attempt?.scenarioNumber) return;
    const revision = attempt.contentRevision;
    state.selectedGrade = revisionToGrade(revision, '7');
    state.selectedExam = String(attempt.examNumber || 1);
    state.selectedScenario = String(attempt.scenarioNumber);
    syncScenarioData();
}

function exactAttemptCriteria(question, points) {
    const criteria = recordedCriteria(question, points);
    if (!criteria) throw new Error('Bu soru için kayıtlı puana uygun rubrik bulunamadı.');
    return criteria.map(criterion => ({
        ...criterion,
        return_card_ids: [...(criterion.return_card_ids || [])]
    }));
}

export function ensureAttemptCriteriaMap(attempt) {
    if (!attempt || !Array.isArray(attempt.ids)) return;
    attempt.criteriaMap = attempt.criteriaMap || {};
    attempt.selectedCriteria = attempt.selectedCriteria || {};
    attempt.evaluatedQuestions = attempt.evaluatedQuestions || {};

    const questions = getAttemptQuestions(attempt);
    questions.forEach(q => {
        if (!attempt.criteriaMap[q.id] || !Array.isArray(attempt.criteriaMap[q.id]) || attempt.criteriaMap[q.id].length === 0) {
            const qPt = attempt.questionPoints?.[q.id] || 15;
            const criteria = attempt.oyssVersion ? oyssCriteria(q, qPt) :
                (isRecordedQuestionPool(attempt.questionPoolVersion) || q.allowed_points
                    ? exactAttemptCriteria(q, qPt) : distributeCriteriaPoints(q.rubric || [], qPt, q));
            if (!criteria) throw new Error('Kayıtlı OYSS rubriği bulunamadı.');
            attempt.criteriaMap[q.id] = criteria.map(c => ({...c, contentRevision: attempt.contentRevision || '1', rubricRevision: attempt.rubricRevision || '1'}));
        }
    });
}

function criterionAward(criterion, selected) {
    if (selected.includes(criterion.id)) return criterion.points || 0;
    if (selected.includes(criterion.id + ':partial')) return criterion.partial_points || 0;
    return criterion.partial_levels?.find(level =>
        selected.includes(criterion.id + ':partial:' + level.points)
    )?.points || 0;
}

function criterionTotal(criteria, selected) {
    return criteria.reduce((sum, criterion) => sum + criterionAward(criterion, selected), 0);
}

function criterionDescription(criterion) {
    if (criterion.partial_levels?.length) {
        const details = criterion.partial_levels.map(level => `${level.points} p: ${level.description}`).join(' ');
        return `${criterion.text} ${details}`;
    }
    return criterion.partial_points
        ? `${criterion.text} Kısmi karşılık (${criterion.partial_points} p): ${criterion.partial_description || criterion.partial_note || ''}`
        : criterion.text;
}

export function getQuestionScore(qId, attempt) {
    if (!attempt || !attempt.criteriaMap || !attempt.criteriaMap[qId]) return 0;
    const criteria = attempt.criteriaMap[qId] || [];
    const selected = attempt.selectedCriteria?.[qId] || [];
    return criterionTotal(criteria, selected);
}

export function getPartialScore(questionPoint) {
    const pt = Number(questionPoint);
    if (SCORING_POLICY.partialScoreMap.hasOwnProperty(pt)) {
        return SCORING_POLICY.partialScoreMap[pt];
    }
    return Math.round(pt / 2);
}

export function calculateQuestionPoints(questions, targetTotal = 100) {
    if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error('Soru puanı hesabı için en az bir soru bulunmalıdır.');
    }

    if (questions.some(question => question.allowed_points)) {
        return assignRecordedExamPoints(questions, targetTotal);
    }
    const n = questions.length;
    const allowed = SCORING_POLICY.allowedPoints;
    const minAllowed = Math.min(...allowed);
    const maxAllowed = Math.max(...allowed);

    if (minAllowed * n > targetTotal || maxAllowed * n < targetTotal) {
        throw new Error(`Soru sayısı (${n}) ve izin verilen puanlarla [${allowed.join(', ')}] hedef ${targetTotal} puana ulaşılamaz.`);
    }

    const weights = questions.map((q, idx) => {
        let w = Number(q.score_weight);
        if (!Number.isFinite(w) || w <= 0) {
            w = q.difficulty === 'hard' ? 18 : (q.difficulty === 'medium' ? 15 : 12);
        }
        return { origIdx: idx, id: q.id, weight: w };
    });

    const totalWeight = weights.reduce((sum, item) => sum + item.weight, 0);
    if (totalWeight <= 0) {
        throw new Error('Toplam soru ağırlığı pozitif bir sayı olmalıdır.');
    }

    // Ağırlıklara göre küçükten büyüğe sırala (kararlı sıra için origIdx tie-breaker)
    const sorted = [...weights].sort((a, b) => a.weight - b.weight || a.origIdx - b.origIdx);
    const sortedIdeal = sorted.map(item => (item.weight * targetTotal) / totalWeight);

    let bestScore = Infinity;
    let bestAssign = null;

    function search(idx, currentSum, prevVal, currentAssign) {
        if (idx === n) {
            if (currentSum === targetTotal) {
                let penalty = 0;
                for (let i = 0; i < n; i++) {
                    const diff = currentAssign[i] - sortedIdeal[i];
                    penalty += diff * diff;
                }
                if (penalty < bestScore) {
                    bestScore = penalty;
                    bestAssign = [...currentAssign];
                }
            }
            return;
        }

        const remaining = n - idx;
        if (currentSum + minAllowed * remaining > targetTotal) return;
        if (currentSum + maxAllowed * remaining < targetTotal) return;

        for (let i = 0; i < allowed.length; i++) {
            const val = allowed[i];
            if (val >= prevVal) { // Monotonluk: ağırlığı büyük olan daha az puan alamaz
                const remMinusOne = remaining - 1;
                const minRemSum = currentSum + val + minAllowed * remMinusOne;
                const maxRemSum = currentSum + val + maxAllowed * remMinusOne;
                if (minRemSum <= targetTotal && targetTotal <= maxRemSum) {
                    currentAssign.push(val);
                    search(idx + 1, currentSum + val, val, currentAssign);
                    currentAssign.pop();
                }
            }
        }
    }

    search(0, 0, minAllowed, []);

    if (!bestAssign) {
        throw new Error(`Soru sayısı (${n}) için [${allowed.join(', ')}] kümesinden uygun puan dağılımı bulunamadı.`);
    }

    // Orijinal soru sırasına geri haritala
    const pointsMap = {};
    for (let i = 0; i < n; i++) {
        pointsMap[sorted[i].id] = bestAssign[i];
    }

    return pointsMap;
}

function formatScore(score) {
    if (typeof score !== 'number' || isNaN(score)) return '0';
    return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export function formatScenarioTitle(scenario) {
    if (!scenario) return "";
    if (typeof scenario === 'string' || typeof scenario === 'number') {
        const m = String(scenario).match(/Senaryo\s*\d+/i);
        if (m) return m[0];
        const num = String(scenario).match(/\d+/);
        return num ? `Senaryo ${num[0]}` : String(scenario);
    }
    const raw = scenario.title || scenario.short_title || scenario.name || '';
    const match = raw.match(/Senaryo\s*\d+/i);
    if (match) return match[0];
    if (scenario.scenario) return `Senaryo ${scenario.scenario}`;
    return raw || 'Senaryo';
}

export function getActiveScenarioNumber() {
    let sc = state.selectedScenario;
    if (typeof sc === 'string') {
        const m = sc.match(/\d+/);
        if (m) return parseInt(m[0], 10);
    }
    if (typeof sc === 'number') return sc;
    return 2;
}

export function getActiveScenario() {
    const scNum = getActiveScenarioNumber();
    const matchingGrade = revisionToGrade(loadedRevision) === getActiveGrade();
    const scenarios = matchingGrade ? (getActiveExamNumber() === 2 ? DATA?.secondExam?.scenarios : DATA?.scenarios) : null;
    if (scenarios?.length) {
        return scenarios.find(s => s.scenario === scNum) || scenarios[0];
    }
    if (getActiveGrade() === '5') {
        return {
            id: "5-2026-2027-D1-Y1-S1",
            grade: 5,
            scenario: 1,
            question_count: 7,
            allocation: [
                { outcome_id: 'FB.5.1.2', count: 2 },
                { outcome_id: 'FB.5.1.3', count: 2 },
                { outcome_id: 'FB.5.1.4', count: 2 },
                { outcome_id: 'FB.5.2.1', count: 1 }
            ]
        };
    }
    if (getActiveGrade() === '6') {
        return {
            id: "6-2026-2027-D1-Y1-S1",
            grade: 6,
            scenario: 1,
            question_count: 8,
            allocation: [
                { outcome_id: 'FB.6.1.1', count: 2 },
                { outcome_id: 'FB.6.1.3', count: 1 },
                { outcome_id: 'FB.6.2.1', count: 2 },
                { outcome_id: 'FB.6.2.2', count: 1 },
                { outcome_id: 'FB.6.2.3', count: 1 },
                { outcome_id: 'FB.6.3.1', count: 1 }
            ]
        };
    }
    return {
        id: "7-2026-2027-D1-Y1-S2",
        grade: 7,
        scenario: 2,
        question_count: 7,
        allocation: DATA?.scenario?.allocation || [
            { outcome_id: 'FB.7.1.1', count: 2 },
            { outcome_id: 'FB.7.1.3', count: 1 },
            { outcome_id: 'FB.7.1.5', count: 1 },
            { outcome_id: 'FB.7.2.1', count: 3 }
        ]
    };
}

function currentGrade7VisualDraft() {
    const draft = DATA?.grade7VisualDraft;
    return getActiveGrade() === '7' && (getActiveExamNumber() === 2 || draft?.allowFirst) ? draft : null;
}

function currentS5VisualPilot() {
    return DATA?.s5VisualPilot && loadedRevision === CONTENT_REVISION && getActiveGrade() === '7' &&
        getActiveExamNumber() === 2 && getActiveScenarioNumber() === 5 ? DATA.s5VisualPilot : null;
}

function pilotIllustration(pilot, outcome) {
    const asset = pilot.illustrations[outcome];
    if (!asset) return null;
    const caption = outcome === 'FB.7.3.3'
        ? '1: Kalpten akciğerlere. 2: Akciğerlerden kalbe. 3: Kalpten vücut dokularına. 4: Vücut dokularından kalbe. 1 ve 3 atardamar, 2 ve 4 toplardamardır. Kanın oksijeni akciğerlerde artar, dokularda azalır.'
        : '';
    return { kind: 'image', visual_type: 'illustration', asset, alt: 'Öğrenme çıktısına ait etiketli model', caption, fit: 'contain' };
}

export function syncScenarioData() {
    if (!DATA) return;
    const scenario = getActiveScenario();
    if (scenario && Array.isArray(scenario.allocation)) {
        scenario.allocation.sort((a, b) => {
            const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
            const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
            return (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
        });
    }
    const activeOutcomes = new Set((scenario?.allocation || []).map(a => a.outcome_id));
    const grade6First = loadedRevision === GRADE6_CONTENT_REVISION && getActiveExamNumber() === 1;
    const isFullPoolGrade = (loadedRevision === GRADE5_CONTENT_REVISION && !DATA.grade5StudyV8980Loaded) ||
        (grade6First && !DATA.grade6StudyRev93Loaded);

    const allC = DATA.allCards || DATA.cards || [];
    const allQ = DATA.allQuestions || DATA.questions || [];

    // Bölüm 7A: 5. sınıfta FB.5.1.1/FB.5.2.2 ve 6. sınıfta FB.6.1.2/FB.6.1.4/FB.6.3.9 study-only olarak ayrı erişilir
    const independentStudyOnly = (DATA.questionPoolVersion === GRADE6_U1_POOL_VERSION || DATA.grade5StudyV8980Loaded)
        ? new Set((DATA.comprehensiveV3?.study_only_outcomes || []).map(doc => doc.outcome_id)) : new Set();
    CARDS = allC
        .filter(c => !independentStudyOnly.has(c.outcome_id) && (!grade6First || c.exam !== 2) &&
            (isFullPoolGrade || activeOutcomes.has(c.outcome_id)))
        .sort((a, b) => {
            const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
            const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
            const diff = (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
            if (diff !== 0) return diff;
            return (a.sequence || 0) - (b.sequence || 0);
        });

    const visualDraft = currentGrade7VisualDraft();
    if (visualDraft) {
        CARDS = CARDS.map(card => Object.hasOwn(visualDraft.quick_visuals, card.id)
            ? {...card, visual: visualDraft.quick_visuals[card.id]} : card);
    }

    const pilot = currentS5VisualPilot();
    if (pilot) {
        const seen = new Set();
        CARDS = CARDS.map(card => {
            const outcome = card.outcome_id;
            const visual = seen.has(outcome) ? null : pilotIllustration(pilot, outcome);
            const supplement = seen.has(outcome) ? '' : pilot.teaching[outcome]?.quick;
            seen.add(outcome);
            const extra = {
                'FB.7.3.1': 'Sindirilemeyen artıklar anüsten uzaklaştırılır.',
                'FB.7.3.3': 'Kan vücuda oksijen ve besin taşır, bazı atıkların uzaklaştırılmasına yardım eder.',
                'FB.7.3.4': 'Bağışçı ile ihtiyaç sahibi birbirini tanımayabilir.'
            }[outcome];
            return { ...card, visual, body: supplement ? [supplement, extra] : card.body };
        });
    }

    QUESTIONS = allQ.filter(q => !q.pilot_points && (!grade6First || q.exam !== 2) && (isFullPoolGrade || activeOutcomes.has(q.outcome_id)) &&
        !DATA.replacedQuestionIds?.has(q.id) && !q.study_only &&
        (!q.visual_draft || (visualDraft && (
            q.visual_scope === 'both' || (q.visual_scope === 'first' ? getActiveExamNumber() === 1 : getActiveExamNumber() === 2)
        ))) && !visualDraft?.archive.has(q.id))
        .map(q => visualDraft?.exclusions.has(q.id)
            ? {...q, incompatible_with: [...new Set([...(q.incompatible_with || []), ...visualDraft.exclusions.get(q.id)])]}
            : q);

    DATA.scenario = scenario;
    profiles = DATA.selection_policy?.scenario_profiles || {};
}

// --- V8.6 & V8.8: 48/48, 72/72 VE 78/78 TAM ÇÖZÜM REHBERİ & ÖRNEK CEVAPLAR SÖZLÜĞÜ ---
export const SAMPLE_ANSWERS_V7 = {
    // FB.7.1.2: Uzay Gözlem Araçları Modelleri
    'FB712-V6-E01': "Güneş panelleri uydunun elektrik enerjisini üretir, çanak anten ise yer istasyonuyla veri iletişimini sağlar.",
    'FB712-V6-E02': "Geniş mercek gök cismine bakan Objektif, dar mercek ise göze bakan Oküler merceğidir.",
    'FB712-V6-E03': "İstasyon astronot barındıran yörünge üssüdür; sonda ise başka gök cisimlerine giden insansız keşif robotudur.",
    'FB712-V6-M01': "Tüplerin kaydırılması mercekler arası mesafeyi değiştirerek görüntünün odak noktasıyla çakışmasını ve netleşmesini sağlar.",
    'FB712-V6-M02': "Işık: Çukur Ayna -> Düz Ayna -> Oküler yolunu izler. Çukur ayna ışığı toplayıp odaklayan birincil yansıtıcıdır.",
    'FB712-V6-H01': "1. Objektif çapı büyütülür (ışık artar). 2. Boru içi mat siyaha boyanır (parlama önlenir). 3. Rover tekerleği genişletilir (basınç düşer, batmaz).",
    // FB.7.1.4: Yıldızların Yaşamı
    'FB714-V7-E01': 'Bulutsunun kendi içine çökmesini sağlayan temel kuvvet kütle çekim kuvvetidir. Çekirdek tepkimeleri başlamadan önceki sıcak ve yoğun ara evreye ön yıldız (protostar) adı verilir.',
    'FB714-V7-E02': 'Bir yıldızın yaşam döngüsü boyunca izleyeceği yolu belirleyen temel faktör yıldızın başlangıç kütlesidir. Başlangıç kütlesi Güneş\'in kütlesinden az olanlar küçük kütleli, katbekat fazla olanlar ise büyük kütleli yıldız yolunu izler.',
    'FB714-V7-E03': 'Güneş ömrünün sonuna doğru önce genişleyerek bir kırmızı dev evresine geçer; ardından dış gaz katmanlarını uzaya savurarak merkezde sıcak bir beyaz cüceye dönüşür.',
    'FB714-V7-E04': 'Gezegenimsi bulutsuların gezegenlerle hiçbir ilgisi yoktur; adları geçmişteki optik teleskoplarda gezegen gibi yuvarlak görünmelerinden gelir. Küçük kütleli yıldızların ömürlerinin sonunda dış gaz katmanlarını uzaya savurması ile oluşur.',
    'FB714-V7-E05': 'Yıldızların yüzey sıcaklıkları renkleriyle doğrudan ilişkilidir. Sıcaklık sıralaması en sıcaktan en soğuğa doğru X > Y > Z (Mavi > Sarı > Kırmızı) şeklindedir.',
    'FB714-V7-E06': 'Öğrenci Kutup Yıldızı\'nın 430 yıl önceki görüntüsünü görmektedir. Çünkü yıldızdan çıkan ışınların Dünya\'ya ulaşması 430 yıl sürer; uzaya bakmak geçmişe bakmaktır.',
    'FB714-V7-M01': '1) B yıldızının başlangıç kütlesi A yıldızından çok daha büyüktür. 2) Şiddetli patlama (süpernova patlaması) büyük kütleli B yıldızında gerçekleşir; nükleer yakıtı tükenen dev çekirdek kendi kütle çekimi altında aniden çökerek şiddetle patlar.',
    'FB714-V7-M02': 'Mavi renkli X yıldızının yüzey sıcaklığı ve ışıma enerjisi kırmızı Y yıldızından çok daha yüksektir. Ancak mavi yıldızlar nükleer yakıtlarını son derece hızlı tükettikleri için yaşam süreleri çok daha kısa olur; kırmızı yıldızlar ise yavaş yakıt tüketerek milyarlarca yıl yaşar.',
    'FB714-V7-M03': 'Öğrencinin yanılgısı ışık yılını bir zaman birimi sanmasıdır. Oysa ışık yılı bir uzaklık (mesafe) birimidir ve ışığın boşlukta 1 Dünya yılında aldığı yol olan yaklaşık 9.46 trilyon kilometreyi ifade eder.',
    'FB714-V7-M04': 'Proxima Centauri\'den çıkan ışık Dünya\'ya 4.2 yılda, Kutup Yıldızı\'ndan çıkan ışık ise 430 yılda ulaşır. Bu durum, gök cisimlerini şimdiki anlarıyla değil, ışıklarının yola çıktığı geçmişteki hâlleriyle gözlemlediğimizi kanıtlar.',
    'FB714-V7-H01': 'Belirleyici temel kriter, süpernova patlamasından sonra geriye kalan çekirdeğin kütlesidir. Geriye kalan çekirdek kütlesi yaklaşık 3 Güneş kütlesinden küçükse nötron yıldızı (pulsar), 3 Güneş kütlesinden büyükse kütle çekimine hiçbir kuvvet direnemez ve cisim bir kara deliğe dönüşür.',
    'FB714-V7-H02': 'Gök bilimci Proxima Centauri\'nin 4.2 yıl önceki, Andromeda Galaksisi\'nin ise 2.5 milyon yıl önceki görüntüsünü görmektedir. Işık hızı sonlu olduğu için astronomik uzaklıklara bakmak aynı zamanda evrenin geçmişinde bir zaman yolculuğu yapmaktır.',
    'FB722-V7-E01': 'Hareket halindeki tüm cisimlerin süratlerinden dolayı sahip olduğu enerjiye kinetik enerji (hareket enerjisi) denir.',
    'FB722-V7-E02': 'Kamyon durduğu için (sürati sıfır olduğu için) kinetik enerjisi sıfırdır. Yer zemininde bulunduğu için (yerden yüksekliği olmadığı için) çekim potansiyel enerjisi de sıfırdır.',
    'FB722-V7-E03': 'K kitabının çekim potansiyel enerjisi L kitabından daha büyüktür (K > L). Çünkü kütleleri eşit cisimlerden yerden yüksekliği daha fazla olanın depoladığı çekim potansiyel enerjisi daha fazladır.',
    'FB722-V7-E04': '5 kg kütleli gülle kumda daha derin bir iz bırakır. Çünkü aynı yükseklikte kütlesi büyük olan cismin çekim potansiyel enerjisi daha fazladır; kuma çarptığında daha fazla iş yapar.',
    'FB722-V7-E05': 'Sıkıştırılmış veya gerilmiş esnek cisimlerde depolanan enerji türüne esneklik potansiyel enerjisi denir.',
    'FB722-V7-E06': '1) Gerilmiş ok yayı: Esneklik potansiyel enerjisi. 2) Koşan atlet: Kinetik enerji. 3) Yüksekte biriken baraj suyu: Çekim potansiyel enerjisi.',
    'FB722-V7-M01': '1) Ağır bilye (2m) takozu daha uzağa iter ve kinetik enerjisi daha büyüktür. 2) Rampadan inen bilyelerin yatay düzleme ulaştıklarında süratleri eşit olur; süratler eşitken kütlesi büyük olanın kinetik enerjisi daha fazla olduğu için takoz üzerinde daha fazla fiziksel iş yapar.',
    'FB722-V7-M02': 'a) Kütlenin etkisi için 1 ve 2 numaralı düzenekler seçilmelidir; yükseklikler sabit tutulup kütleler değiştirilmiştir. b) Yüksekliğin etkisi için 1 ve 3 numaralı düzenekler seçilmelidir; kütleler sabit tutulup yükseklikler değiştirilmiştir.',
    'FB722-V7-M03': '1) Kalın yayın önündeki bilye daha uzağa fırlar; çünkü kalın ve sert yaylar aynı miktarda sıkıştırıldığında daha fazla esneklik potansiyel enerjisi depolar. 2) Bağımsız değişken: Yayın kalınlığı (cinsi); Bağımlı değişken: Bilyenin fırlama mesafesi (depolanan esneklik enerjisi); Kontrol edilen değişken: Sıkışma miktarı ve bilye kütlesi.',
    'FB722-V7-M04': 'Göçmen kuş aynı anda iki enerji türüne sahiptir: 1) Süratle hareket ettiği için kinetik enerji, 2) Yerden 30 metre yüksekte bulunduğu için çekim potansiyel enerjisi. Kuşun toplam mekanik enerjisi bu iki enerjinin toplamına eşittir.',
    'FB722-V7-H01': '1) Benzerlikler: Her ikisi de mekanik enerji türüdür, cisimlerin iş yapabilme yeteneğini gösterir ve uluslararası birimleri joule (J)dür. 2) Farklılıklar: Kinetik enerji cisimlerin hareketinden (sürat ve kütle) kaynaklanırken; çekim potansiyel enerjisi cisimlerin konumundan (yerden yükseklik ve kütle) kaynaklanan depolanmış enerjidir.',
    'FB722-V7-H02': '1) Çekim potansiyel enerjisi sıralaması yükseklik ilişkisine göre A > C > B şeklindedir (yer seviyesindeki B\'de sıfırdır). 2) Kinetik enerji sıralaması ise B > C > A şeklindedir. Potansiyel enerjinin kinetik enerjiye dönüştüğü en alçak nokta olan B noktasında sürat ve kinetik enerji maksimumdur.'
};

/**
 * V8.6: 48/48 ve 72/72 tüm açık uçlu soruların örnek çözümlerini eksiksiz döndüren güçlendirilmiş yardımcı
 */
export function getQuestionSampleAnswer(q) {
    if (!q) return '';
    if (typeof q.sample_answer === 'string' && q.sample_answer.trim().length > 0) {
        return q.sample_answer.trim();
    }
    if (q.rubric && typeof q.rubric === 'object' && typeof q.rubric.full_credit === 'string' && q.rubric.full_credit.trim().length > 0) {
        return q.rubric.full_credit.trim();
    }
    if (q.id && SAMPLE_ANSWERS_V7[q.id]) {
        return SAMPLE_ANSWERS_V7[q.id];
    }
    // Kriterlerden birleştirerek tam puanlık paragraf oluştur
    const criteria = Array.isArray(q.rubric) ? q.rubric : (q.rubric && Array.isArray(q.rubric.criteria) ? q.rubric.criteria : (Array.isArray(q.criteria) ? q.criteria : []));
    if (criteria.length > 0) {
        const parts = criteria.map(c => {
            if (c.scoring && typeof c.scoring.full === 'string' && c.scoring.full.trim()) return c.scoring.full.trim();
            if (c.text && typeof c.text === 'string' && c.text.trim()) return c.text.trim();
            if (c.description && typeof c.description === 'string' && c.description.trim()) return c.description.trim();
            return '';
        }).filter(Boolean);
        if (parts.length > 0) return parts.join(' ');
    }
    return 'Örnek çözüm: Soru kökünde sorulan fen kazanımına uygun gerekçeli ve tam puanlık MEB açıklaması.';
}

// --- VERİ YÜKLEME ---
function requestActiveData(revision) {
    if (activeDataRequest?.revision !== revision || !identityIs(activeDataRequest.owner)) activeDataRequest = { revision, owner:identity() };
    return activeDataRequest;
}

function applyLoadedData(revision, incoming) {
    const base = CONTENT_PATHS[revision];
    if (!base || !incoming) return false;
    requestActiveData(revision);
    DATA = incoming;
    ASSET_BASE = base;
    loadedRevision = revision;
    const contentScene = $('scene-yazili');
    if (contentScene) {
        contentScene.classList.remove('content-v2', 'content-v3');
        contentScene.classList.add('content-v6');
    }

    syncScenarioData();

    // Eski kayıtları sürümlü uyarlama + OYSS puan bütünlüğü ve bozuk .88 kayıt onarımı
    let migratedAny = false;
    if (state.attempt && (state.attempt.contentRevision || '1') === revision && Array.isArray(state.attempt.ids)) {
        if (reconcileAttemptQuestionPoints(state.attempt, revision)) {
            migratedAny = true;
        }

        // Ölçüt temelli değerlendirme migrasyonu (Henüz tamamlanmamış aktif çalışmalar için)
        if (!state.attempt.finished && (!state.attempt.evaluationVersion || state.attempt.evaluationVersion < SCORING_POLICY.evaluationVersion)) {
            ensureAttemptCriteriaMap(state.attempt);
            state.attempt.evaluationVersion = SCORING_POLICY.evaluationVersion;
            state.attempt.selectedCriteria = state.attempt.selectedCriteria || {};
            state.attempt.evaluatedQuestions = state.attempt.evaluatedQuestions || {};
            migratedAny = true;
        }
    }
    if (state.attemptsByRouteKey && typeof state.attemptsByRouteKey === 'object') {
        for (const stored of Object.values(state.attemptsByRouteKey)) {
            if (stored && stored !== state.attempt && (stored.contentRevision || '1') === revision && Array.isArray(stored.ids)) {
                if (reconcileAttemptQuestionPoints(stored, revision)) {
                    migratedAny = true;
                }
            }
        }
    }
    if (migratedAny) {
        saveState();
    }
    return true;
}

const OYSS_ALLOWED_POINTS = new Set([5, 10, 15, 20, 25]);

function isModernOyssAttempt(attempt) {
    return Boolean(attempt && (attempt.oyssVersion || attempt.profile === 'oyss'));
}

function validateOyssStructureAndPlan(attempt) {
    if (!attempt || !Array.isArray(attempt.ids) || attempt.ids.length === 0) {
        return { error: 'Bu kaydın soru listesi eksik veya bozuk.' };
    }
    const seenIds = new Set();
    for (const id of attempt.ids) {
        if (typeof id !== 'string' || !id.trim()) {
            return { error: 'Bu kayıtta geçersiz soru kimliği bulunuyor.' };
        }
        if (seenIds.has(id)) {
            return { error: 'Bu kayıtta yinelenen soru kimliği bulunuyor.' };
        }
        seenIds.add(id);
    }

    const qp = attempt.questionPoints;
    if (!qp || typeof qp !== 'object' || Array.isArray(qp)) {
        return { error: 'Bu kaydın soru puan planı eksik.' };
    }
    const qpKeys = Object.keys(qp);
    if (qpKeys.length !== seenIds.size || qpKeys.some(k => !seenIds.has(k))) {
        return { error: 'Bu kaydın puan planı soru listesiyle birebir eşleşmiyor.' };
    }

    let total = 0;
    for (const id of attempt.ids) {
        const p = qp[id];
        if (typeof p !== 'number' || !Number.isInteger(p) || !OYSS_ALLOWED_POINTS.has(p)) {
            return { error: 'Bu kaydın soru puan planı geçersiz veya eksik.' };
        }
        total += p;
    }
    if (total !== SCORING_POLICY.targetTotal) {
        return { error: 'Bu kaydın toplam puan planı 100 puanla uyuşmuyor.' };
    }
    return { error: null, seenIds, qp };
}

function validateOyssCriteriaAndSelections(attempt, expectedPointsMap = null, { checkStoredScores = true } = {}) {
    const cm = attempt?.criteriaMap;
    if (!cm || typeof cm !== 'object' || Array.isArray(cm)) {
        return { error: 'Bu kaydın dondurulmuş rubrik haritası eksik.' };
    }
    const selMap = attempt?.selectedCriteria;
    if (selMap !== undefined && selMap !== null && (typeof selMap !== 'object' || Array.isArray(selMap))) {
        return { error: 'Bu kaydın seçili ölçüt haritası bozuk.' };
    }
    const rubricPoints = {};
    let totalRubricPoints = 0;
    let totalEarned = 0;

    for (const id of attempt.ids) {
        const criteria = cm[id];
        if (!Array.isArray(criteria) || criteria.length === 0) {
            return { error: 'Bu kayıtta rubrik ölçütü eksik olan soru(lar) bulunuyor.' };
        }
        const seenCritIds = new Set();
        const tokenToCritId = new Map();
        let qSum = 0;

        for (const c of criteria) {
            if (!c || typeof c !== 'object' || Array.isArray(c)) {
                return { error: 'Bu kayıtta geçersiz rubrik ölçütü bulunuyor.' };
            }
            if (typeof c.id !== 'string' || !c.id.trim()) {
                return { error: 'Bu kayıtta kimliği eksik rubrik ölçütü bulunuyor.' };
            }
            if (seenCritIds.has(c.id)) {
                return { error: 'Bu kayıtta yinelenen rubrik ölçütü kimliği bulunuyor.' };
            }
            seenCritIds.add(c.id);

            if (typeof c.points !== 'number' || !Number.isInteger(c.points) || c.points <= 0) {
                return { error: 'Bu kaydın rubrik ölçüt puanları geçersiz.' };
            }
            tokenToCritId.set(c.id, c.id);

            if (c.partial_levels !== undefined && c.partial_levels !== null) {
                if (!Array.isArray(c.partial_levels)) {
                    return { error: 'Bu kaydın kısmi puan düzeyleri bozuk.' };
                }
                const seenLevels = new Set();
                for (const lvl of c.partial_levels) {
                    if (!lvl || typeof lvl !== 'object' || Array.isArray(lvl)) {
                        return { error: 'Bu kayıtta geçersiz kısmi puan düzeyi bulunuyor.' };
                    }
                    const lp = lvl.points;
                    if (typeof lp !== 'number' || !Number.isInteger(lp) || lp <= 0 || lp >= c.points) {
                        return { error: 'Bu kayıtta tam puanı aşan veya geçersiz kısmi puan düzeyi bulunuyor.' };
                    }
                    if (seenLevels.has(lp)) {
                        return { error: 'Bu kayıtta yinelenen kısmi puan düzeyi bulunuyor.' };
                    }
                    seenLevels.add(lp);
                    tokenToCritId.set(`${c.id}:partial:${lp}`, c.id);
                }
            }

            if (c.partial_points !== undefined && c.partial_points !== null && c.partial_points !== 0) {
                const pp = c.partial_points;
                if (typeof pp !== 'number' || !Number.isInteger(pp) || pp <= 0 || pp >= c.points) {
                    return { error: 'Bu kayıtta tam puanla uyumsuz veya geçersiz kısmi puan değeri bulunuyor.' };
                }
                tokenToCritId.set(`${c.id}:partial`, c.id);
            }

            qSum += c.points;
        }

        if (!OYSS_ALLOWED_POINTS.has(qSum)) {
            return { error: 'Bu kaydın rubrik toplamı geçerli soru puan aralığıyla uyuşmuyor.' };
        }
        if (expectedPointsMap && qSum !== expectedPointsMap[id]) {
            return { error: 'Bu kaydın puan planı ile kayıtlı rubrik ölçütleri uyuşmuyor.' };
        }

        const sel = selMap?.[id];
        let selArr = [];
        if (sel !== undefined && sel !== null) {
            if (!Array.isArray(sel)) {
                return { error: 'Bu kaydın soru ölçüt seçimleri bozuk.' };
            }
            const seenTokens = new Set();
            const chosenCritIds = new Set();
            for (const tok of sel) {
                if (typeof tok !== 'string' || !tok) {
                    return { error: 'Bu kayıtta geçersiz ölçüt seçim belirteci bulunuyor.' };
                }
                if (seenTokens.has(tok) || !tokenToCritId.has(tok)) {
                    return { error: 'Bu kayıtta rubrikle eşleşmeyen ölçüt seçimi bulunuyor.' };
                }
                const critId = tokenToCritId.get(tok);
                if (chosenCritIds.has(critId)) {
                    return { error: 'Aynı ölçüt için çakışan birden fazla puan seçimi bulunuyor.' };
                }
                seenTokens.add(tok);
                chosenCritIds.add(critId);
            }
            selArr = sel;
        }

        const qEarned = criterionTotal(criteria, selArr);
        if (typeof qEarned !== 'number' || !Number.isInteger(qEarned) || qEarned < 0 || qEarned > qSum) {
            return { error: 'Hesaplanan soru puanı geçerli sınırlar dışında.' };
        }
        if (checkStoredScores && attempt.scores && attempt.scores[id] !== undefined && attempt.scores[id] !== null) {
            const sc = attempt.scores[id];
            if (typeof sc !== 'number' || !Number.isInteger(sc) || sc < 0 || sc > qSum) {
                return { error: 'Kayıtlı soru puanı geçerli sınırlar dışında.' };
            }
        }

        rubricPoints[id] = qSum;
        totalRubricPoints += qSum;
        totalEarned += qEarned;
    }

    if (totalRubricPoints !== SCORING_POLICY.targetTotal) {
        return { error: 'Bu kaydın rubrik toplamı 100 puanla uyuşmuyor.' };
    }
    if (!Number.isInteger(totalEarned) || totalEarned < 0 || totalEarned > SCORING_POLICY.targetTotal) {
        return { error: 'Hesaplanan sınav puanı geçerli sınırlar dışında.' };
    }
    return { error: null, rubricPoints };
}

function getAttemptIntegrityError(attempt) {
    if (!attempt || !Array.isArray(attempt.ids) || attempt.ids.length === 0) {
        return isModernOyssAttempt(attempt) && !attempt?.finished ? 'Bu kaydın soru listesi eksik veya bozuk.' : null;
    }
    if (attempt.finished || !isModernOyssAttempt(attempt)) return null;
    if (!Array.isArray(attempt.questionSnapshot) || attempt.questionSnapshot.length !== attempt.ids.length ||
        attempt.questionSnapshot.some((q,i)=>q?.id!==attempt.ids[i]))
        return 'Bu OYSS kaydının özgün soru görüntüsü eksik; güncel sorularla eski cevapları eşleştirmek güvenli değil.';

    const base = validateOyssStructureAndPlan(attempt);
    if (base.error) return base.error;

    const rub = validateOyssCriteriaAndSelections(attempt, base.qp, { checkStoredScores: true });
    if (rub.error) return rub.error;

    return null;
}

function renderAttemptIntegrityGuard(targetContainer, attempt, questions, errMsg) {
    if (!targetContainer) return;
    const listItems = (questions && questions.length ? questions : (attempt?.ids || []).map(id => ({ id }))).map((qu, idx) => {
        const ans = displayedAnswer(attempt, qu.id).trim();
        return `<li style="margin:6px 0;"><strong>Soru ${idx + 1}:</strong> ${ans ? esc(ans) : '<span style="color:#94a3b8;">(Boş)</span>'}</li>`;
    }).join('');
    const count = (questions && questions.length) || (attempt?.ids?.length || 0);
    const guardId = targetContainer.id === 'practice-single-question-container'
        ? 'exam-integrity-guard-practice' : 'exam-integrity-guard-panel';
    targetContainer.innerHTML = `
        <div id="${guardId}" class="exam-integrity-guard-panel" data-exam-integrity-guard="1" role="alert" style="padding:20px;border-radius:16px;background:rgba(248,113,113,0.12);border:1px solid rgba(248,113,113,0.45);text-align:left;">
            <h3 style="margin:0 0 8px;color:#fca5a5;"><i class="fas fa-shield-alt"></i> Kayıt Bütünlüğü Uyarısı</h3>
            <p style="margin:0 0 10px;color:#e2e8f0;line-height:1.55;">${esc(errMsg)} Yanlış puan etiketi, skor gösterimi, hatalı PDF çıktısı ve değerlendirmeyi bitirme işlemleri güvenlik nedeniyle durduruldu. Yazdığın cevaplar ve dondurulmuş kayıt verileri silinmeden korundu.</p>
            <details style="margin:10px 0 16px;color:#cbd5e1;">
                <summary style="cursor:pointer;font-weight:700;color:#38bdf8;">Korunan Cevaplarını Görüntüle (${count} soru)</summary>
                <ul style="margin:8px 0 0 18px;padding:0;line-height:1.5;">${listItems}</ul>
            </details>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
                <button type="button" class="exam-btn-primary" data-integrity-action="new"><i class="fas fa-redo"></i> Yeni Prova Başlat</button>
                <button type="button" class="exam-btn-secondary" data-integrity-action="scope"><i class="fas fa-sliders-h"></i> Kapsam Seçimine Dön</button>
            </div>
        </div>
    `;
    const btnNew = targetContainer.querySelector('[data-integrity-action="new"]');
    if (btnNew) {
        btnNew.onclick = () => {
            setupPracticeNewMode = true;
            goToStep('practice');
        };
    }
    const btnScope = targetContainer.querySelector('[data-integrity-action="scope"]');
    if (btnScope) {
        btnScope.onclick = () => goToStep('scope');
    }
}

function reconcileAttemptQuestionPoints(attempt, revision) {
    if (!attempt || !Array.isArray(attempt.ids) || attempt.ids.length === 0) return false;
    if (attempt.finished) return false;

    if (isModernOyssAttempt(attempt)) {
        if (!Array.isArray(attempt.questionSnapshot) || attempt.questionSnapshot.length !== attempt.ids.length ||
            attempt.questionSnapshot.some((q,i)=>q?.id!==attempt.ids[i])) return false;
        // Yapısal ön doğrulama: yalnızca tam, benzersiz kimlikli ve geçerli 100p planı olan (eski .88 yanlış dağılımlı)
        // ve tüm dondurulmuş rubrik/kısmi/seçim şeması sağlam kayıtlar onarılır. Eksik/fazla/boş plan asla üzerine yazılmaz.
        const base = validateOyssStructureAndPlan(attempt);
        if (base.error) return false;

        const rub = validateOyssCriteriaAndSelections(attempt, null, { checkStoredScores: false });
        if (rub.error || !rub.rubricPoints) return false;

        const mismatch = attempt.ids.some(id => base.qp[id] !== rub.rubricPoints[id]) ||
            attempt.totalPoints !== SCORING_POLICY.targetTotal;
        if (mismatch) {
            attempt.questionPoints = rub.rubricPoints;
            attempt.totalPoints = SCORING_POLICY.targetTotal;
            attempt.scoringVersion = SCORING_POLICY.version;
            return true;
        }
        return false;
    }

    const needsMigration = !attempt.scoringVersion ||
        attempt.scoringVersion < SCORING_POLICY.version ||
        !attempt.questionPoints ||
        Object.keys(attempt.questionPoints).length === 0 ||
        Object.values(attempt.questionPoints).some(p => !SCORING_POLICY.allowedPoints.includes(p));

    const hasGrade7Snapshot = revisionToGrade(revision) === '7' &&
        attempt.ids.every(id => Number.isInteger(attempt.questionPoints?.[id]));
    if (needsMigration && !hasGrade7Snapshot) {
        const qs = getAttemptQuestions(attempt);
        if (qs.length === attempt.ids.length) {
            try {
                attempt.questionPoints = isRecordedQuestionPool(attempt.questionPoolVersion)
                    ? assignRecordedExamPoints(qs)
                    : calculateQuestionPoints(qs, SCORING_POLICY.targetTotal);
                attempt.totalPoints = SCORING_POLICY.targetTotal;
                attempt.scoringVersion = SCORING_POLICY.version;
                return true;
            } catch (e) {
                console.warn('Soru puanı migrasyon uyarısı:', e);
            }
        }
    }
    return false;
}

function validSecondExam(exam, teaching, existingIds, {grade = 7, questionCount = 41, outcomeCount = 5, studyCount = 5} = {}) {
    if (exam?.exam !== 2 || teaching?.exam !== 2 ||
        !Array.isArray(exam.scenarios) || exam.scenarios.length !== 5 ||
        !Array.isArray(exam.questions) || exam.questions.length !== questionCount ||
        !Array.isArray(teaching.cards) || !Array.isArray(teaching.outcomes) ||
        !Array.isArray(teaching.comprehensive) || teaching.comprehensive.length !== outcomeCount ||
        !Array.isArray(teaching.studyOnly) || teaching.studyOnly.length !== studyCount ||
        !teaching.visualCredits) return false;
    const byId = new Map(exam.questions.map(q => [q?.id, q]));
    const lessons = new Map(teaching.cards.map(c => [c?.id, c?.outcome_id]));
    const independent = new Set(teaching.studyOnly.map(doc => doc?.outcome_id));
    if (byId.size !== questionCount || exam.questions.some(q =>
        !q?.id || !q.stem || !q.sample_answer || existingIds.has(q.id) || independent.has(q.outcome_id) ||
        !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
        !q.allowed_points.every(points => recordedCriteria(q, points)) ||
        !Array.isArray(q.return_card_ids) || !q.return_card_ids.length ||
        q.return_card_ids.some(id => lessons.get(id) !== q.outcome_id) ||
        (q.visual_required && (!q.visual?.asset || !q.visual.alt)) ||
        !Array.isArray(q.incompatible_with) ||
        q.incompatible_with.some(id => !byId.get(id)?.incompatible_with?.includes(q.id)))) return false;
    return exam.scenarios.every((scenario, index) => scenario?.grade === grade && scenario?.exam === 2 && scenario.scenario === index + 1 &&
        Array.isArray(scenario.allocation) && scenario.allocation.every(row =>
            row && Number.isInteger(row.count) && row.count > 0 && !independent.has(row.outcome_id)) &&
        scenario.allocation.reduce((sum, row) => sum + row.count, 0) === scenario.question_count);
}

function installSecondExam(data, exam, teaching, base, grade) {
    data.secondExam = exam;
    data.allQuestions.push(...exam.questions.map(q => ({ ...q, assetBase: base, grade, exam: 2 })));
    const independentCards = teaching.studyOnly.flatMap(doc => doc.cards || []);
    data.allCards.push(...[...teaching.cards, ...independentCards].map(c => ({
        ...c, assetBase: base, grade, exam: 2
    })));
    data.allOutcomes.push(...teaching.outcomes);
    data.comprehensiveV3.outcomes.push(...teaching.comprehensive);
    data.comprehensiveV3.study_only_outcomes.push(...teaching.studyOnly);
    data.visualCredits = { ...data.visualCredits, ...teaching.visualCredits };
    if (teaching.quickSummaries || teaching.quick_summaries) {
        data.quickSummaries = { ...(data.quickSummaries || {}), ...(teaching.quickSummaries || teaching.quick_summaries) };
    }
}

async function loadGrade7VisualDraft(data, teaching, base) {
    const response = await fetchExamPackage(base + 'v8.9.68/g7-2y-a.json');
    if (!response.ok) throw new Error('7. sınıf yerel A paketi yüklenemedi.');
    const draft = await response.json();
    const bank = new Map(data.allQuestions.map(question => [question.id, question]));
    const cards = new Map(teaching.cards.map(card => [card.id, card.outcome_id]));
    const ids = new Set(draft.questions.map(question => question.id));
    if (draft.version !== 'g7-2y-a-v1' || draft.exam !== 2 || ids.size !== 16 || draft.questions.length !== ids.size ||
        draft.archive_ids.length !== 16 || draft.retained_ids.length !== 9 ||
        [...draft.archive_ids, ...draft.retained_ids].some(id => !bank.has(id)) ||
        draft.questions.some(question => bank.has(question.id) || !question.stem || !question.sample_answer ||
            !question.allowed_points?.length || !question.allowed_points.every(points => recordedCriteria(question, points)) ||
            !question.return_card_ids?.length || question.return_card_ids.some(id => cards.get(id) !== question.outcome_id))) {
        throw new Error('7. sınıf A soru sürümü, kapsamı veya rubriği geçersiz.');
    }

    const archive = new Set(draft.archive_ids);
    const exclusions = new Map();
    for (const [left, right] of draft.incompatible_pairs) {
        if (left === right || [left, right].some(id => archive.has(id) || (!bank.has(id) && !ids.has(id)))) {
            throw new Error('7. sınıf A paketi soru dışlaması geçersiz.');
        }
        for (const [id, other] of [[left, right], [right, left]]) {
            if (!exclusions.has(id)) exclusions.set(id, new Set());
            exclusions.get(id).add(other);
        }
    }
    data.allQuestions.push(...draft.questions.map(question => ({
        ...question, assetBase: base, grade: 7, exam: 2, visual_draft: true
    })));
    data.grade7VisualDraft = {...draft, archive, exclusions};
}

async function loadGrade7VisualGroupB(data, base) {
    const response = await fetchExamPackage(base + 'v8.9.69/g7-2y-b.json');
    if (!response.ok) throw new Error('7. sınıf yerel B paketi yüklenemedi.');
    const packet = await response.json();
    const draft = data.grade7VisualDraft;
    const bank = new Map(data.allQuestions.map(question => [question.id, question]));
    const cards = new Map(data.allCards.map(card => [card.id, card.outcome_id]));
    const added = new Set(packet.questions.map(question => question.id));
    if (!draft || packet.version !== 'g7-2y-b-v1' || packet.exam !== 2 || added.size !== 22 ||
        packet.questions.length !== added.size || Object.keys(packet.decisions).length !== 51 ||
        Object.keys(packet.decisions).some(id => !bank.has(id)) ||
        packet.questions.some(question => bank.has(question.id) || !question.stem || !question.sample_answer ||
            !question.allowed_points?.length || !question.allowed_points.every(points => recordedCriteria(question, points)) ||
            !question.return_card_ids?.length || question.return_card_ids.some(id => cards.get(id) !== question.outcome_id))) {
        throw new Error('7. sınıf B soru sürümü, kapsamı veya rubriği geçersiz.');
    }

    const archive = new Set([...draft.archive, ...packet.archive_ids]);
    for (const [left, right] of packet.incompatible_pairs) {
        if (left === right || [left, right].some(id => archive.has(id) || (!bank.has(id) && !added.has(id)))) {
            throw new Error('7. sınıf B paketi soru dışlaması geçersiz.');
        }
        for (const [id, other] of [[left, right], [right, left]]) {
            if (!draft.exclusions.has(id)) draft.exclusions.set(id, new Set());
            draft.exclusions.get(id).add(other);
        }
    }
    data.allQuestions.push(...packet.questions.map(question => ({
        ...question, assetBase: base, grade: 7, exam: 2, visual_draft: true
    })));
    data.grade7VisualDraft = {
        ...draft,
        version: 'g7-2y-a-b-v1',
        archive,
        quick_visuals: {...draft.quick_visuals, ...packet.quick_visuals},
        section_visuals: {...draft.section_visuals, ...packet.section_visuals},
        section_tables: {...draft.section_tables, ...packet.section_tables},
        section_additional: packet.section_additional
    };
}

async function loadGrade7VisualGroupC(data, base) {
    const response = await fetchExamPackage(base + 'v8.9.70/g7-visual-c.json');
    if (!response.ok) throw new Error('7. sınıf yerel C paketi yüklenemedi.');
    const packet = await response.json();
    const draft = data.grade7VisualDraft;
    const bank = new Map(data.allQuestions.map(question => [question.id, question]));
    const cards = new Map(data.allCards.map(card => [card.id, card.outcome_id]));
    const added = new Set(packet.questions.map(question => question.id));
    if (!draft || packet.version !== 'g7-visual-c-v1' || added.size !== 26 ||
        packet.questions.length !== added.size ||
        packet.archive_ids.some(id => !bank.has(id) && !added.has(id)) ||
        packet.questions.some(question => bank.has(question.id) || !question.stem || !question.sample_answer ||
            !question.allowed_points?.length || !question.allowed_points.every(points => recordedCriteria(question, points)) ||
            !question.return_card_ids?.length || question.return_card_ids.some(id => !cards.has(id) ||
                (cards.get(id) !== question.outcome_id && !((question.presentation_of || question.id) === 'FB715-C-V1-H01' && id === 'FB714-V7-K08'))))) {
        throw new Error('7. sınıf C soru sürümü, kapsamı veya rubriği geçersiz.');
    }

    for (const [left, right] of packet.incompatible_pairs) {
        if (left === right || [left, right].some(id => !bank.has(id) && !added.has(id))) {
            throw new Error('7. sınıf C paketi soru dışlaması geçersiz.');
        }
        for (const [id, other] of [[left, right], [right, left]]) {
            if (!draft.exclusions.has(id)) draft.exclusions.set(id, new Set());
            draft.exclusions.get(id).add(other);
        }
    }
    for (const question of data.allQuestions) {
        if (question.visual_draft && /^FB(713|721|722)-B-/.test(question.id)) question.visual_scope = 'both';
        if (question.id === 'FB733-A-V1-E01') {
            question.visual = {...question.visual, caption: 'X kalpten gelen hattı, Z kalbe dönen hattı gösterir.'};
        }
    }
    data.allQuestions.push(...packet.questions.map(question => ({
        ...question, assetBase: base, grade: 7, exam: question.visual_scope === 'first' ? 1 : 2, visual_draft: true
    })));
    data.grade7VisualDraft = {
        ...draft,
        version: 'g7-visual-a-b-c-v1',
        allowFirst: true,
        archive: new Set([...draft.archive, ...packet.archive_ids]),
        quick_visuals: {...draft.quick_visuals, ...packet.quick_visuals},
        section_visuals: {...draft.section_visuals, ...packet.section_visuals},
        section_tables: {...draft.section_tables, ...packet.section_tables},
        section_additional: {...draft.section_additional, ...packet.section_additional}
    };
}

async function loadGrade7MebiV1(data, base) {
    const response = await fetchExamPackage(appendAssetVersion(base + 'v8.9.74/g7-mebi-v1.json'));
    if (!response.ok) throw new Error('7. sınıf MEBİ v8.9.74 paketi yüklenemedi.');
    const packet = await response.json();
    const draft = data.grade7VisualDraft;
    const bank = new Map(data.allQuestions.map(q => [q.id, q]));
    const cards = new Map(data.allCards.map(c => [c.id, c.outcome_id]));
    const added = new Set(packet.questions.map(q => q.id));
    if (!draft || packet.version !== 'g7-mebi-v1' || added.size !== 6 ||
        packet.questions.length !== added.size ||
        packet.archive_ids.some(id => !bank.has(id)) ||
        packet.questions.some(q => bank.has(q.id) || !q.stem || !q.sample_answer ||
            !q.allowed_points?.length || !q.allowed_points.every(p => recordedCriteria(q, p)) ||
            !q.return_card_ids?.length || q.return_card_ids.some(id => cards.get(id) !== q.outcome_id))) {
        throw new Error('7. sınıf MEBİ v8.9.74 soru sürümü, kapsamı veya rubriği geçersiz.');
    }

    // Inherit existing exclusions from superseded IDs onto their new wrapper IDs
    for (const q of packet.questions) {
        if (q.supersedes && draft.exclusions.has(q.supersedes)) {
            for (const other of draft.exclusions.get(q.supersedes)) {
                if (other === q.id || packet.archive_ids.includes(other)) continue;
                for (const [a, b] of [[q.id, other], [other, q.id]]) {
                    if (!draft.exclusions.has(a)) draft.exclusions.set(a, new Set());
                    draft.exclusions.get(a).add(b);
                }
            }
        }
    }
    // Add explicit mutual exclusions
    for (const [left, right] of packet.incompatible_pairs) {
        if (left === right || [left, right].some(id => !bank.has(id) && !added.has(id))) {
            throw new Error('7. sınıf MEBİ v8.9.74 soru dışlaması geçersiz.');
        }
        for (const [id, other] of [[left, right], [right, left]]) {
            if (!draft.exclusions.has(id)) draft.exclusions.set(id, new Set());
            draft.exclusions.get(id).add(other);
        }
    }
    data.allQuestions.push(...packet.questions.map(q => ({
        ...q,
        assetBase: base,
        grade: 7,
        exam: q.visual_scope === 'first' ? 1 : 2,
        visual_draft: true
    })));
    data.grade7VisualDraft = {
        ...draft,
        version: 'g7-mebi-v1',
        archive: new Set([...draft.archive, ...packet.archive_ids])
    };
}

const REV90_QUICK_VISUALS = {
    'FB.7.1.1': [{ asset: 'assets/g7-visual-c-v1/teach-space-photos.svg', caption: 'Uzay teknolojileri ve gözlem araçları.' }],
    'FB.7.1.2': [],
    'FB.7.1.3': [{ asset: 'assets/g7-2y-b-v1/713-e01.svg', caption: 'Dünya yörüngesindeki insan yapımı uzay kirliliği kaynakları.' }],
    'FB.7.1.4': [{ asset: 'assets/g7-visual-c-v1/teach-cycle.svg', caption: 'Başlangıç kütlesine göre yıldızların yaşam döngüsü.' }],
    'FB.7.1.5': [{ asset: 'assets/g7-visual-c-v1/715-capsama.svg', caption: 'Dünya, Güneş sistemi, Samanyolu galaksisi ve evren kapsama ilişkisi.' }],
    'FB.7.2.1': [{ asset: 'assets/g7-2y-b-v1/721-e01.svg', caption: 'Kuvvet yönünde yer değiştirme varsa fiziksel anlamda iş yapılır.' }],
    'FB.7.2.2': [
        { asset: 'assets/v8.9.72/722-h01.svg', caption: 'Hareket enerjisini karşılaştırırken kütle ve sürat koşullarını belirle.' },
        { asset: 'assets/v8.9.72/722-m01.svg', caption: 'Aynı yerde yükseklik sabitken ağırlığı, ağırlık sabitken yüksekliği karşılaştır.' }
    ],
    'FB.7.2.3': [{ asset: 'assets/g7-2y-b-v1/teach-pendulum.svg', caption: 'Salınım sırasında çekim potansiyel enerjisi ile kinetik enerji birbirine dönüşür.' }],
    'FB.7.3.1': [{ asset: 'assets/g7-s5-pilot-v1/study-digest.svg', caption: 'Sindirim kanalındaki organlar ve besin yolu.' }],
    'FB.7.3.2': [{ asset: 'assets/g7-1d2y-study/732-01.webp', caption: 'Sindirim sistemi sağlığını destekleyen günlük alışkanlıklar.' }],
    'FB.7.3.3': [{ asset: 'assets/g7-s5-pilot-v1/study-circulation.svg', caption: 'Küçük ve büyük kan dolaşımı döngüleri.' }],
    'FB.7.3.4': [{ asset: 'assets/g7-2y-b-v1/734-m01.svg', caption: 'Düzenli ve gönüllü kan bağışı toplumsal ihtiyacı destekler.' }],
    'FB.7.3.5': [{ asset: 'assets/g7-1d2y-study/735-01.webp', caption: 'Dolaşım sistemi sağlığını destekleyen hareketli yaşam alışkanlıkları.' }],
    'FB.7.3.6': [{ asset: 'assets/g7-2y-a-v1/teach-resp.svg', caption: 'Solunum yolu organları ve akciğerler.' }],
    'FB.7.3.7': [{ asset: 'assets/g7-1d2y-study/737-01.webp', caption: 'Solunum sistemi sağlığını koruyan temiz hava ve dengeli yaşam.' }],
    'FB.7.3.8': [{ asset: 'assets/g7-1d2y-study/738-01.webp', caption: 'Böbrekler, iki üreter, mesane ve tek üretra ile boşaltım sistemi.' }],
    'FB.7.3.9': [{ asset: 'assets/g7-1d2y-study/739-01.webp', caption: 'Boşaltım sistemi sağlığını destekleyen su tüketimi ve düzenli yaşam.' }]
};

async function loadGrade7StudyRev90(data, base) {
    const [qRes, dRes] = await Promise.all([
        fetchExamPackage(appendAssetVersion(base + 'v8.9.72/quick-reviewed.json')),
        fetchExamPackage(appendAssetVersion(base + 'v8.9.72/deep-reviewed.json'))
    ]);
    if (!qRes.ok || !dRes.ok) return;
    const quickRev = await qRes.json();
    const deepRev = await dRes.json();

    // 1. Apply rev90 compact Quick summaries for all 17 outcomes (preserving 94 historical card IDs)
    const quickSummaries = { ...(data.quickSummaries || {}) };
    for (const [oid, entry] of Object.entries(quickRev.outcomes || {})) {
        const displayTitle = oid === 'FB.7.3.4' ? 'Kan ve Organ Bağışı' : entry.title;
        quickSummaries[oid] = {
            title: displayTitle,
            bullets: Array.isArray(entry.bullets) ? entry.bullets : [],
            visuals: (REV90_QUICK_VISUALS[oid] || []).map(v => ({ ...v, assetBase: base })),
            legacy_return_ids: Array.isArray(entry.legacy_return_ids) ? entry.legacy_return_ids : []
        };
    }
    data.quickSummaries = quickSummaries;

    // 2. Apply rev90 Deep reviewed patches to comprehensiveV3.outcomes & study_only_outcomes
    const allDeepDocs = [
        ...(data.comprehensiveV3?.outcomes || []),
        ...(data.comprehensiveV3?.study_only_outcomes || [])
    ];
    for (const doc of allDeepDocs) {
        const oid = doc.outcome_id;
        if (oid === 'FB.7.3.4') {
            doc.short_title = 'Kan ve Organ Bağışı';
        }
        const patch = deepRev.outcomes?.[oid];
        if (!patch) continue;

        if (patch.replace_sections && Array.isArray(doc.sections)) {
            for (const sec of doc.sections) {
                const rep = patch.replace_sections[sec.id];
                if (!rep) continue;
                if (rep.heading) sec.heading = rep.heading;
                if (Array.isArray(rep.paragraphs) && rep.paragraphs.length) sec.paragraphs = [...rep.paragraphs];
                if (rep.table) sec.table = rep.table;
            }
        }
        if (Array.isArray(patch.append_before_research) && Array.isArray(doc.sections) && doc.sections.length) {
            const firstSec = doc.sections[0];
            const existing = Array.isArray(firstSec.paragraphs) ? firstSec.paragraphs : [];
            const toAdd = patch.append_before_research.filter(p => !existing.some(e => e.includes(p.slice(0, 32))));
            if (toAdd.length) firstSec.paragraphs = [...toAdd, ...existing];
        }
        if (oid === 'FB.7.1.1' && Array.isArray(doc.sections)) {
            for (const sec of doc.sections) {
                if (Array.isArray(sec.paragraphs)) {
                    sec.paragraphs = sec.paragraphs.map(p =>
                        p.replace(/ışık kirliliğinden (?:hiç )?etkilenmez/gi, 'Dünya atmosferinin bulanıklık ve soğurma etkilerinden büyük ölçüde kaçınır')
                    );
                }
            }
        }
    }

    // 3. Upgrade study visuals to unclipped v8.9.72 SVGs, eliminate duplicates, and prevent section_additional duplication
    const draft = data.grade7VisualDraft;
    if (draft) {
        const sv = { ...(draft.section_visuals || {}) };
        const sa = { ...(draft.section_additional || {}) };
        const st = { ...(draft.section_tables || {}) };

        // Helper so renderComprehensiveVisualBlock always recognizes image blocks
        const mkImg = (asset, caption) => ({ kind: 'image', visual_type: 'illustration', asset, caption, alt: caption });

        // Fix clipped 722-h01 & 722-m01 SVGs with v8.9.72 padded viewBox versions
        if (Array.isArray(sv['FB.7.2.2'])) {
            sv['FB.7.2.2'] = sv['FB.7.2.2'].map(v => {
                if (!v || !v.asset) return v;
                if (v.asset.endsWith('722-h01.svg')) return { ...v, kind: v.kind || 'image', visual_type: v.visual_type || 'illustration', asset: 'assets/v8.9.72/722-h01.svg' };
                if (v.asset.endsWith('722-m01.svg')) return { ...v, kind: v.kind || 'image', visual_type: v.visual_type || 'illustration', asset: 'assets/v8.9.72/722-m01.svg' };
                return v;
            });
        }
        // Remove duplicate 721-e01.svg in FB.7.2.1 section 1 -> distinct 721-h01-kosullar.svg
        if (Array.isArray(sv['FB.7.2.1']) && sv['FB.7.2.1'].length >= 2) {
            sv['FB.7.2.1'] = sv['FB.7.2.1'].map((v, i) => i === 1
                ? mkImg('assets/g7-visual-c-v1/721-h01-kosullar.svg', 'Kuvvet ve yer değiştirme doğrultusuna göre fiziksel iş koşulları.')
                : v
            );
        }
        // Remove duplicate teach-cycle.svg in FB.7.1.4 section 4
        if (Array.isArray(sv['FB.7.1.4']) && sv['FB.7.1.4'].length >= 5) {
            sv['FB.7.1.4'] = sv['FB.7.1.4'].map((v, i) => i === 4 ? null : v);
        }
        // FB.7.2.3: distinct fall + spring-ramp (sec 0), A/B/C pendulum + U-track (sec 1), P/R ramps + brake (sec 2)
        sv['FB.7.2.3'] = [
            mkImg('assets/g7-2y-b-v1/723-retained-fall.svg', 'Serbest bırakılan top düşerken çekim potansiyel enerjisi kinetik enerjiye dönüşür.'),
            mkImg('assets/v8.9.72/teach-pendulum-abc.svg', 'Sarkaç A’dan B’ye inerken kinetik enerji artar; B’den C’ye çıkarken çekim potansiyel enerjisi artar.'),
            mkImg('assets/g7-2y-b-v1/723-h01.svg', 'Farklı sürtünmeli P ve R yüzeylerinde mekanik enerjinin bir bölümü ısıl enerjiye dönüşür.')
        ];
        sa['fb723-bolum-1'] = mkImg('assets/g7-2y-b-v1/723-m01.svg', 'Sıkıştırılmış yaydan ayrılan araba yatay hareketle rampaya çıkarken enerji dönüşür.');
        sa['fb723-bolum-2'] = mkImg('assets/v8.9.72/teach-u-track.svg', 'Sürtünmesiz U biçimli pistte top en altta en hızlıdır ve karşı tarafta başlangıç düzeyine ulaşır.');
        sa['fb723-bolum-3'] = mkImg('assets/g7-visual-c-v1/bisiklet-fren.webp', 'Fren yapan bisiklette hareket enerjisinin bir bölümü sürtünmeyle ısıl enerjiye dönüşür.');

        // FB.7.3.1: villus close-up connected ONLY to small intestine in sec 2
        if (Array.isArray(sv['FB.7.3.1']) && sv['FB.7.3.1'].length >= 3) {
            sv['FB.7.3.1'] = sv['FB.7.3.1'].map((v, i) => i === 2
                ? mkImg('assets/v8.9.72/teach-villus-only.svg', 'İnce bağırsak iç yüzeyindeki villuslar emilim yüzey alanını artırır.')
                : v
            );
        }
        // FB.7.3.6: alveolus gas exchange with explicit O2 (alveol -> kan) and CO2 (kan -> alveol) labels
        if (Array.isArray(sv['FB.7.3.6']) && sv['FB.7.3.6'].length >= 2) {
            sv['FB.7.3.6'] = sv['FB.7.3.6'].map((v, i) => i === 1
                ? mkImg('assets/v8.9.72/teach-alveolus-gas.svg', 'Alveollerde oksijen (O₂) alveolden kana, karbondioksit (CO₂) kandan alveole geçer.')
                : v
            );
        }
        // Remove duplicate section_additional entries already shown in section_visuals
        delete sa['fb722-potansiyel'];
        delete sa['fb713-risk'];

        // Remove stale section_tables overrides where deep-reviewed.json provides updated tables
        delete st['fb731-bolum-2'];
        delete st['fb733-bolum-1'];
        delete st['fb736-bolum-3'];

        draft.section_visuals = sv;
        draft.section_additional = sa;
        draft.section_tables = st;
    }
}


async function loadGrade7DavosV8976(data, base) {
    const [pRes, qRes, dRes] = await Promise.all([
        fetchExamPackage(appendAssetVersion(base + 'v8.9.78/g7-davos-patch.json')),
        fetchExamPackage(appendAssetVersion(base + 'v8.9.88/g7-quick-v89154.json')),
        fetchExamPackage(appendAssetVersion(base + 'v8.9.88/g7-deep-v89154.json'))
    ]);
    if (!pRes.ok || !qRes.ok || !dRes.ok) {
        throw new Error('7. sınıf Davos v8.9.76 paketi yüklenemedi.');
    }
    const patchPkg = await pRes.json();
    const quickPkg = await qRes.json();
    const deepPkg = await dRes.json();

    // 1. Preserve original 3 historical questions untouched; push 3 new versioned IDs + archive old IDs + inherit exclusions
    const qMap = new Map(data.allQuestions.map(q => [q.id, q]));
    const draftForPatch = data.grade7VisualDraft;
    const newArchive = new Set(draftForPatch?.archive || []);
    const newExclusions = draftForPatch?.exclusions || new Map();

    const remapRubricList = (list, oldId, newId, rubricTexts) => {
        if (!Array.isArray(list)) return list;
        return list.map(r => {
            const nextId = typeof r.id === 'string' && r.id.startsWith(oldId + '-')
                ? newId + r.id.slice(oldId.length)
                : r.id;
            const suffix = typeof r.id === 'string' && r.id.startsWith(oldId + '-')
                ? r.id.slice(oldId.length + 1)
                : '';
            const nextText = (rubricTexts && (rubricTexts[suffix] || rubricTexts[r.id] || rubricTexts[nextId])) || r.text;
            const nextScoring = (r.scoring && typeof r.scoring === 'object' && r.scoring.full && nextText !== r.text)
                ? { ...r.scoring, full: nextText }
                : r.scoring;
            return { ...r, id: nextId, text: nextText, ...(nextScoring ? { scoring: nextScoring } : {}) };
        });
    };

    for (const spec of (patchPkg.superseding_questions || [])) {
        const oldQ = qMap.get(spec.supersedes);
        if (!oldQ || qMap.has(spec.id)) continue;
        const cloned = structuredClone(oldQ);
        cloned.id = spec.id;
        cloned.supersedes = spec.supersedes;
        if (spec.title) cloned.title = spec.title;
        if (spec.stem) cloned.stem = spec.stem;
        if (spec.sample_answer) cloned.sample_answer = spec.sample_answer;
        if (cloned.rubrics && typeof cloned.rubrics === 'object') {
            for (const ptsKey of Object.keys(cloned.rubrics)) {
                cloned.rubrics[ptsKey] = remapRubricList(cloned.rubrics[ptsKey], spec.supersedes, spec.id, spec.rubric_texts);
            }
        }
        if (Array.isArray(cloned.rubric)) {
            cloned.rubric = remapRubricList(cloned.rubric, spec.supersedes, spec.id, spec.rubric_texts);
        }
        if (spec.rubrics) {
            cloned.rubrics = Object.fromEntries(Object.entries(spec.rubrics).map(([points, criteria]) =>
                [points, criteria.map(criterion => ({
                    ...criterion,
                    return_card_ids: [...(cloned.return_card_ids || [])]
                }))]));
            cloned.rubric = cloned.rubrics[String(cloned.allowed_points[0])];
            delete cloned.answer_visual;
            delete cloned.accepted_alternatives;
        }
        if (spec.visual) cloned.visual = spec.visual;
        data.allQuestions.push(cloned);
        qMap.set(cloned.id, cloned);
        newArchive.add(spec.supersedes);

        // Inherit existing exclusions from superseded ID onto new ID + mutual exclusion between old and new
        if (newExclusions.has(spec.supersedes)) {
            for (const other of [...newExclusions.get(spec.supersedes)]) {
                if (other === spec.id || other === spec.supersedes) continue;
                for (const [a, b] of [[spec.id, other], [other, spec.id]]) {
                    if (!newExclusions.has(a)) newExclusions.set(a, new Set());
                    newExclusions.get(a).add(b);
                }
            }
        }
        for (const [a, b] of [[spec.id, spec.supersedes], [spec.supersedes, spec.id]]) {
            if (!newExclusions.has(a)) newExclusions.set(a, new Set());
            newExclusions.get(a).add(b);
        }
    }
    for (const [id, partner] of [
        ['FB722-V8-E01-D1', 'FB722-V8-E06-D1'],
        ['FB722-V8-E06-D1', 'FB722-V8-E01-D1']
    ]) {
        if (!newExclusions.has(id)) newExclusions.set(id, new Set());
        newExclusions.get(id).add(partner);
    }
    if (draftForPatch) {
        draftForPatch.archive = newArchive;
        draftForPatch.exclusions = newExclusions;
    }

    const mkDual = (slug, shortTitle, extra = {}) => ({
        kind: 'image',
        visual_type: 'illustration',
        asset: 'assets/v8.9.76/' + slug + '-dark.webp',
        print_asset: 'assets/v8.9.76/' + slug + '-print.webp',
        assetBase: base,
        short_title: shortTitle,
        caption: shortTitle,
        alt: shortTitle,
        fit: 'contain',
        ...extra
    });

    const V76 = {
        spaceTools: mkDual('g7-711-space-tools', 'Uzay Araştırma ve Gözlem Araçları (Ölçekli değildir)', {
            quick_labels: ['Üst: Roket · Uzay Mekiği · Uzay Sondası', 'Alt: Yapay Uydu · Uzay İstasyonu · Uzay Teleskobu', 'Ölçekli değildir'],
            panel_layout: 'cols-3',
            panel_captions: [
                { title: 'Üst Sol · Uzay Roketi', detail: 'Araçları Dünya dışına taşır.', tone: 'info' },
                { title: 'Üst Orta · Uzay Mekiği', detail: 'Uzaya gidip geri dönebilir.', tone: 'info' },
                { title: 'Üst Sağ · Uzay Sondası', detail: 'İnsansız gök cismi keşfi yapar.', tone: 'info' },
                { title: 'Alt Sol · Yapay Uydu', detail: 'Haberleşme ve yer gözlemi yapar.', tone: 'positive' },
                { title: 'Alt Orta · Uzay İstasyonu', detail: 'Astronotların yaşam ve deney üssüdür.', tone: 'positive' },
                { title: 'Alt Sağ · Uzay Teleskobu', detail: 'Atmosfer dışında net gözlem yapar.', tone: 'positive' }
            ]
        }),
        telescopeModel: mkDual('g7-712-telescope-model', 'Uzay Gözlem Aracı Modeli: Taslak → Kurulum → Test ve Geliştirme', {
            quick_labels: ['1. Taslak & Atık Malzeme', '2. Kurulum', '3. Model Test & Geliştirme'],
            panel_layout: 'cols-3',
            panel_captions: [
                { title: '1. Taslak ve Atık Malzeme', detail: 'Amaç belirlenir, taslak çizilir; rulo, bant ve mercek seçilir.', tone: 'info' },
                { title: '2. Gövde ve Mercek Kurulumu', detail: 'Her parçanın gerçek araçtaki görevi açıkça eşleştirilir.', tone: 'warn' },
                { title: '3. Model Testi ve Geliştirme', detail: 'Güvenli hedefle test edilir, kanıta göre geliştirilir.', tone: 'positive' }
            ]
        }),
        starLifecycle: mkDual('g7-714-star-lifecycle', 'Başlangıç Kütlesine Göre Yıldızların İki Yaşam Yolu', {
            quick_labels: ['Solda ortak başlangıç: Bulutsu → Önyıldız', 'Üst: Küçük kütleli yıldız → Kırmızı dev → Gezegenimsi bulutsu → Beyaz cüce', 'Alt: Büyük kütleli yıldız → Kırmızı süperdev → Süpernova → Nötron yıldızı veya kara delik'],
            panel_layout: 'rows-2',
            panel_captions: [
                { title: 'Üst Yol · Küçük Kütleli Yıldız (Güneş Benzeri)', detail: 'Bulutsu → Önyıldız → Küçük Kütleli Yıldız → Kırmızı Dev → Gezegenimsi Bulutsu → Beyaz Cüce', tone: 'info' },
                { title: 'Alt Yol · Büyük Kütleli Yıldız', detail: 'Bulutsu → Önyıldız → Büyük Kütleli Yıldız → Kırmızı Süperdev (Üstdev) → Süpernova → Nötron Yıldızı VEYA Kara Delik', tone: 'warn' }
            ]
        }),
        cosmicHierarchy: mkDual('g7-715-cosmic-hierarchy', 'Kozmik Kapsama İlişkisi (Ölçekli değildir)', {
            quick_labels: ['Dıştan içe: Evren → Samanyolu → Güneş Sistemi → Dünya', 'Ölçekli değildir'],
            panel_layout: 'tags',
            caption_tags: ['1. Evren (En Büyük Kapsam)', '⊃ 2. Samanyolu Galaksisi', '⊃ 3. Güneş Sistemi', '⊃ 4. Dünya', 'Not: Gösterim ölçekli değildir']
        }),
        kineticFactors: mkDual('g7-722-kinetic-factors', 'Kinetik Enerjiyi Etkileyen Değişkenler (Kontrollü Karşılaştırma)', {
            asset: 'assets/v8.9.78/g7-722-kinetic-factors-dark.svg',
            print_asset: 'assets/v8.9.78/g7-722-kinetic-factors-print.svg',
            quick_labels: ['Mavi üst: 2 kg, 4 m/s · Mavi alt: 2 kg, 8 m/s', 'Yeşil üst: 2 kg, 6 m/s · Yeşil alt: 4 kg, 6 m/s'],
            panel_layout: 'rows-2',
            panel_captions: [
                { title: 'Üst Panel · Sürat Etkisi (Mavi Özdeş 2 kg Araçlar)', detail: 'Üst: 2 kg, 4 m/s · Alt: 2 kg, 8 m/s → Kütle aynıyken sürat arttıkça kinetik enerji artar.', tone: 'info' },
                { title: 'Alt Panel · Kütle Etkisi (Yeşil Araçlar, Eşit 6 m/s)', detail: 'Üst: 2 kg (boş), 6 m/s · Alt: 4 kg (yüklü), 6 m/s → Sürat aynıyken kütle arttıkça kinetik enerji artar.', tone: 'positive' }
            ]
        }),
        potentialCrates: mkDual('g7-722-potential-crates', 'Çekim Potansiyel Enerjisi: Ağırlık ve Yükseklik (Aynı Yer, Ortak Zemin)', {
            quick_labels: ['Sol: K (20 N, h)', 'Orta: L (40 N, h)', 'Üst Sağ: M (20 N, 2h)'],
            panel_layout: 'cols-3',
            panel_captions: [
                { title: 'Sol · K Sandığı (20 N, h)', detail: 'Referans karşılaştırma sandığı.', tone: 'info' },
                { title: 'Orta · L Sandığı (40 N, h)', detail: 'K ile aynı yükseklikte, daha ağır → ÇPE(L) > ÇPE(K).', tone: 'warn' },
                { title: 'Üst Sağ · M Sandığı (20 N, 2h)', detail: 'K ile aynı ağırlıkta, daha yüksek → ÇPE(M) > ÇPE(K).', tone: 'positive' }
            ]
        }),
        springEnergy: mkDual('g7-723-spring-energy', 'Yayda Esneklik Potansiyel Enerjisinin Kinetik Enerjiye Dönüşümü', {
            quick_labels: ['Sol: Sıkışmış Yay (EPE)', 'Sağ: Açılan Yay → Hareketli Araba (KE)'],
            panel_layout: 'cols-2',
            panel_captions: [
                { title: 'Sol · Sıkıştırılmış Yay (Başlangıç)', detail: 'Araba durgundur; enerji sıkışmış yayda esneklik potansiyel enerjisi olarak depolanır.', tone: 'warn' },
                { title: 'Sağ · Açılan Yay (Serbest Bırakılınca)', detail: 'Yay açılırken depolanan esneklik potansiyel enerjisi arabanın kinetik enerjisine dönüşür.', tone: 'positive' }
            ]
        }),
        rampFriction: mkDual('g7-723-ramp-friction', 'Eğik Düzlem ve Sürtünme: Mekanik Enerjinin Isı ve Sese Dönüşümü', {
            quick_labels: [
                'Üst: Sürtünme daha az olduğundan mekanik enerjinin daha küçük bir bölümü ısıl enerjiye dönüşür. Araba daha uzağa ilerler.',
                'Alt: Sürtünme daha fazla olduğundan mekanik enerji daha hızlı azalır. Enerjinin bir bölümü ısıl enerjiye ve sese dönüşür. Toplam enerji korunur.'
            ],
            panel_layout: 'rows-2',
            panel_captions: [
                { title: 'Üst · Az Sürtünmeli Yüzey', detail: 'Sürtünme daha az olduğundan mekanik enerjinin daha küçük bir bölümü ısıl enerjiye dönüşür. Araba daha uzağa ilerler.', tone: 'info' },
                { title: 'Alt · Çok Sürtünmeli Yüzey', detail: 'Sürtünme daha fazla olduğundan mekanik enerji daha hızlı azalır. Enerjinin bir bölümü ısıl enerjiye ve sese dönüşür. Toplam enerji korunur.', tone: 'warn' }
            ]
        }),
        digestVillus: mkDual('g7-731-digest-villus', 'Sindirim Sistemi Organları ve İnce Bağırsakta Villus Yapısı', {
            asset: 'assets/v8.9.148/g7-731-digest-villus-r21-print.svg',
            print_asset: 'assets/v8.9.148/g7-731-digest-villus-r21-print.svg',
            quick_labels: ['1 Ağız · 2 Yutak · 3 Yemek borusu · 4 Karaciğer · 5 Mide', '6 Pankreas · 7 İnce bağırsak · 8 Kalın bağırsak · 9 Anüs', '10 Villus (ince bağırsakta emilim yüzeyini artıran çıkıntı)'],
            panel_layout: 'cols-2',
            panel_captions: [
                { title: 'Sol · Sindirim Kanalı ve Yardımcı Organlar', detail: '1 Ağız · 2 Yutak · 3 Yemek borusu · 4 Karaciğer · 5 Mide · 6 Pankreas · 7 İnce bağırsak · 8 Kalın bağırsak · 9 Anüs.', tone: 'info' },
                { title: 'Sağ · İnce Bağırsak Villus Kesiti', detail: '10 Villus: Parmaksı çıkıntılar emilim yüzey alanını artırarak besinlerin emilimini kolaylaştırır.', tone: 'positive' }
            ]
        }),
        bloodComponents: mkDual('g7-733-blood-components', 'Kanın Dört Temel Bileşeni ve Görevleri', {
            quick_labels: ['Üst Sol: Plazma', 'Üst Sağ: Alyuvar', 'Alt Sol: Akyuvar', 'Alt Sağ: Kan Pulcukları'],
            panel_layout: 'cols-2',
            panel_captions: [
                { title: 'Üst Sol · Plazma (Kan Sıvısı)', detail: 'Besin, atık ve kan hücrelerini taşır.', tone: 'warn' },
                { title: 'Üst Sağ · Alyuvarlar', detail: 'Akciğer ile dokular arasında gaz taşınmasına katkı sağlar.', tone: 'negative' },
                { title: 'Alt Sol · Akyuvarlar', detail: 'Vücudu mikroplara karşı savunmada görev alır.', tone: 'info' },
                { title: 'Alt Sağ · Kan Pulcukları', detail: 'Yaralanmalarda kanın pıhtılaşmasına yardım eder.', tone: 'positive' }
            ]
        }),
        respOrgans: mkDual('g7-736-resp-organs', 'Solunum Sistemi Organları ve Diyafram', {
            asset: 'assets/v8.9.154/g7-736-resp-organs-r26-print.svg',
            print_asset: 'assets/v8.9.154/g7-736-resp-organs-r26-print.svg',
            quick_labels: ['1 Burun boşluğu · 2 Yutak · 3 Gırtlak · 4 Soluk borusu', '5 Bronş · 6 Bronşçuk · 7 Akciğer · 8 Diyafram'],
            panel_layout: 'tags',
            caption_tags: ['1 Burun boşluğu · 2 Yutak · 3 Gırtlak · 4 Soluk borusu', '5 Bronş · 6 Bronşçuk · 7 Akciğer · 8 Diyafram']
        }),
        bottleAlveoli: mkDual('g7-736-bottle-alveoli', 'Şişe-Balon Solunum Modeli ve Alveolde Gaz Alışverişi', {
            quick_labels: ['Sol: Şişe Modeli (Boru/Y/Balon/Şişe/Alt Zar)', 'Sağ: Alveol (O₂: Alveol→Kan · CO₂: Kan→Alveol)'],
            panel_layout: 'cols-2',
            panel_captions: [
                { title: 'Sol · Şişe-Balon Modeli Temsilleri', detail: 'Boru: Soluk borusu · Y boru: Bronşlar · Pembe balonlar: Akciğerler · Şişe: Göğüs kafesi · Mavi alt zar: Diyafram.', tone: 'info' },
                { title: 'Sağ · Alveolde Gaz Okları', detail: 'O₂: Alveol → Kılcal damar (kana) · CO₂: Kılcal damar (kandan) → Alveol.', tone: 'positive' }
            ]
        })
    };

    const V76_QUICK_VISUALS = {
        'FB.7.1.1': [V76.spaceTools],
        'FB.7.1.2': [V76.telescopeModel],
        'FB.7.1.3': [{ asset: 'assets/g7-2y-b-v1/713-e01.svg', assetBase: base, caption: 'Dünya yörüngesindeki insan yapımı uzay kirliliği kaynakları.' }],
        'FB.7.1.4': [V76.starLifecycle],
        'FB.7.1.5': [V76.cosmicHierarchy],
        'FB.7.2.1': [{ asset: 'assets/g7-2y-b-v1/721-e01.svg', assetBase: base, caption: 'Kuvvet doğrultusunda yer değiştirme varsa o kuvvet fiziksel iş yapar.' }],
        'FB.7.2.2': [V76.kineticFactors, V76.potentialCrates],
        'FB.7.2.3': [V76.springEnergy, V76.rampFriction],
        'FB.7.3.1': [V76.digestVillus],
        'FB.7.3.2': [{ asset: 'assets/g7-1d2y-study/732-01.webp', assetBase: base, caption: 'Sindirim sistemi sağlığını destekleyen günlük alışkanlıklar.' }],
        'FB.7.3.3': [
            { asset: 'assets/g7-s5-pilot-v1/study-circulation.svg', assetBase: base, caption: 'Küçük dolaşım: Kalp → Akciğer → Kalp. Büyük dolaşım: Kalp → Vücut → Kalp. Gri damarlarda yönü ok uçlarından izle.' },
            V76.bloodComponents
        ],
        'FB.7.3.4': [{ asset: 'assets/g7-2y-b-v1/734-m01.svg', assetBase: base, caption: 'Düzenli ve gönüllü kan bağışı toplumsal ihtiyacı destekler.' }],
        'FB.7.3.5': [{ asset: 'assets/g7-1d2y-study/735-01.webp', assetBase: base, caption: 'Dolaşım sistemi sağlığını destekleyen hareketli yaşam alışkanlıkları.' }],
        'FB.7.3.6': [V76.respOrgans, V76.bottleAlveoli],
        'FB.7.3.7': [{ asset: 'assets/g7-1d2y-study/737-01.webp', assetBase: base, caption: 'Solunum sistemi sağlığını koruyan temiz hava ve dengeli yaşam.' }],
        'FB.7.3.8': [{ asset: 'assets/g7-1d2y-study/738-01.webp', assetBase: base, caption: 'Böbrekler, iki üreter, mesane ve tek üretra ile boşaltım sistemi.' }],
        'FB.7.3.9': [{ asset: 'assets/g7-1d2y-study/739-01.webp', assetBase: base, caption: 'Boşaltım sistemi sağlığını destekleyen su tüketimi ve düzenli yaşam.' }]
    };

    // 2. Update all 17 Quick summaries
    const quickSummaries = { ...(data.quickSummaries || {}) };
    for (const [oid, entry] of Object.entries(quickPkg.outcomes || {})) {
        quickSummaries[oid] = {
            title: entry.title,
            study_only: Boolean(entry.study_only),
            bullets: Array.isArray(entry.bullets) ? [...entry.bullets] : [],
            visuals: (V76_QUICK_VISUALS[oid] || []).map(v => ({ ...v, assetBase: v.assetBase || base })),
            legacy_return_ids: Array.isArray(entry.legacy_return_ids) ? [...entry.legacy_return_ids] : []
        };
    }
    data.quickSummaries = quickSummaries;

    // 3. Apply Deep v8.9.76 updates + strip any internal R8/TYMM/page-ref/jargon leaks from student-facing strings
    const sanitizeStudentText = (txt) => {
        if (typeof txt !== 'string') return txt;
        return txt
            .replace(/\s*\((?:R8|TYMM)[^)]*\)/gi, '')
            .replace(/\bTYMM’de\b/gi, 'Ders kitabında')
            .replace(/\bTYMM\b/gi, 'ders programı')
            .replace(/\bR8\s*s\.\s*\d+\b/gi, '')
            .replace(/\s{2,}/g, ' ')
            .trim();
    };

    const allDeepDocs = [
        ...(data.comprehensiveV3?.outcomes || []),
        ...(data.comprehensiveV3?.study_only_outcomes || [])
    ];
    for (const doc of allDeepDocs) {
        const oid = doc.outcome_id;
        const patch = deepPkg.outcomes?.[oid];
        if (patch) {
            if (patch.short_title) doc.short_title = patch.short_title;
            if (patch.hero_summary) doc.hero_summary = patch.hero_summary;
            if (Array.isArray(patch.roadmap)) doc.roadmap = patch.roadmap;
            if (patch.replace_sections && Array.isArray(doc.sections)) {
                for (const sec of doc.sections) {
                    const rep = patch.replace_sections[sec.id];
                    if (!rep) continue;
                    if (rep.heading) sec.heading = rep.heading;
                    if (rep.lead) sec.lead = rep.lead;
                    if (Array.isArray(rep.paragraphs) && rep.paragraphs.length) sec.paragraphs = [...rep.paragraphs];
                    if (Array.isArray(rep.info_cards) && rep.info_cards.length) sec.info_cards = rep.info_cards.map(c => ({ ...c }));
                    if (rep.table) sec.table = rep.table;
                }
            }
        }
        if (Array.isArray(patch?.r26_append_paragraphs) && doc.sections?.[0]) {
            doc.sections[0].paragraphs = [...(doc.sections[0].paragraphs || []), ...patch.r26_append_paragraphs];
        }
        if (oid === 'FB.7.1.3') {
            const softenCollision = value => {
                if (typeof value === 'string') return value.replace(/(?:Sadece )?o anki çarpışmayı önler/gi, 'O anki çarpışma riskini azaltır');
                if (Array.isArray(value)) return value.map(softenCollision);
                if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) => [k, softenCollision(v)]));
                return value;
            };
            doc.sections = softenCollision(doc.sections || []);
        }
        if (oid === 'FB.7.1.2' && Array.isArray(doc.sections) && doc.sections[0]) {
            doc.sections[0].visual = { ...V76.telescopeModel };
        }
        if (doc.hero_summary) doc.hero_summary = sanitizeStudentText(doc.hero_summary);
        if (Array.isArray(doc.roadmap)) {
            doc.roadmap.forEach(r => { if (r.label) r.label = sanitizeStudentText(r.label); });
        }
        if (Array.isArray(doc.sections)) {
            const fallbackTitles = {
                'FB711-COMP-LIGHT': '5. Işık Kirliliği ve Doğru Aydınlatma',
                'FB713-COMP-EVAL': '4. Uzay Kirliliği Çözüm Değerlendirmesi',
                'FB714-COMP-PATHS': '5. Yıldız Yaşam Yollarının Özeti'
            };
            doc.sections.forEach(sec => {
                if (!sec.heading && fallbackTitles[sec.id]) sec.heading = fallbackTitles[sec.id];
                if (sec.heading) sec.heading = sanitizeStudentText(sec.heading);
                if (sec.lead) sec.lead = sanitizeStudentText(sec.lead);
                if (Array.isArray(sec.paragraphs)) sec.paragraphs = sec.paragraphs.map(sanitizeStudentText);
                if (Array.isArray(sec.info_cards)) {
                    sec.info_cards.forEach(ic => {
                        if (ic.title) ic.title = sanitizeStudentText(ic.title);
                        if (ic.text) ic.text = sanitizeStudentText(ic.text);
                    });
                }
                if (sec.visual?.alt) sec.visual.alt = sanitizeStudentText(sec.visual.alt);
                if (sec.visual?.caption) sec.visual.caption = sanitizeStudentText(sec.visual.caption);
            });
        }
    }

    // 4. Wire the 12 new dark/print WebP visuals into Deep section_visuals & remove duplicate tables
    const draft = data.grade7VisualDraft;
    if (draft) {
        const sv = { ...(draft.section_visuals || {}) };
        const sa = { ...(draft.section_additional || {}) };
        const st = { ...(draft.section_tables || {}) };

        if (Array.isArray(sv['FB.7.1.1'])) {
            sv['FB.7.1.1'] = sv['FB.7.1.1'].map((v, i) => i === 0 ? { ...V76.spaceTools } : v);
        }
        if (Array.isArray(sv['FB.7.1.4'])) {
            sv['FB.7.1.4'] = sv['FB.7.1.4'].map((v, i) => i === 2 ? { ...V76.starLifecycle } : v);
        }
        if (Array.isArray(sv['FB.7.1.5'])) {
            sv['FB.7.1.5'] = sv['FB.7.1.5'].map((v, i) => i === 1 ? { ...V76.cosmicHierarchy } : v);
        }
        if (Array.isArray(sv['FB.7.2.2'])) {
            sv['FB.7.2.2'] = sv['FB.7.2.2'].map((v, i) => {
                if (i === 0) return { ...V76.kineticFactors };
                if (i === 1) return { ...V76.potentialCrates };
                return v;
            });
        }
        sv['FB.7.2.3'] = [
            { ...V76.springEnergy },
            { kind: 'image', visual_type: 'illustration', asset: 'assets/v8.9.72/teach-pendulum-abc.svg', assetBase: base, caption: 'Sarkaç A’dan B’ye inerken kinetik enerji artar; B’den C’ye çıkarken çekim potansiyel enerjisi artar.', alt: 'A, B ve C konumlarında sarkaç enerji dönüşümü.' },
            { ...V76.rampFriction }
        ];
        sa['fb723-bolum-1'] = { kind: 'image', visual_type: 'illustration', asset: 'assets/g7-2y-b-v1/723-retained-fall.svg', assetBase: base, caption: 'Serbest bırakılan top düşerken çekim potansiyel enerjisi kinetik enerjiye dönüşür.', alt: 'Serbest düşen top enerji dönüşümü.' };

        if (Array.isArray(sv['FB.7.3.1'])) {
            sv['FB.7.3.1'] = sv['FB.7.3.1'].map((v, i) => i === 0 ? { ...V76.digestVillus } : v);
        }
        if (Array.isArray(sv['FB.7.3.3'])) {
            sv['FB.7.3.3'] = sv['FB.7.3.3'].map((v, i) => {
                if (i === 1) return { kind: 'image', visual_type: 'illustration', asset: 'assets/g7-s5-pilot-v1/study-circulation.svg', assetBase: base, caption: 'Gri damarlarda akış yönünü ok uçları gösterir. Kalpten akciğere ve vücuttan kalbe dönen kan oksijence fakirdir. Akciğerden kalbe ve kalpten vücuda giden kan oksijence zengindir.', alt: 'Küçük ve büyük kan dolaşımı şeması.' };
                if (i === 2) return { ...V76.bloodComponents };
                return v;
            });
        }
        if (Array.isArray(sv['FB.7.3.6'])) {
            sv['FB.7.3.6'] = sv['FB.7.3.6'].map((v, i) => {
                if (i === 0) return { ...V76.respOrgans };
                if (i === 3) return { ...V76.bottleAlveoli };
                return v;
            });
        }

        delete st['fb711-araclar'];
        delete st['fb713-risk'];
        delete st['fb721-faktor'];
        delete st['fb722-kinetik'];

        draft.section_visuals = sv;
        draft.section_additional = sa;
        draft.section_tables = st;
        draft.version = 'g7-davos-v8.9.85';
    }

    // 4. Apply G7 Davos v8.9.85 targeted question patch + FB.7.1.1 watchout/Nüzhet fix
    await loadGrade7DavosV8985(data, base);
}

async function loadGrade7DavosV8985(data, base) {
    const res = await fetchExamPackage(appendAssetVersion(base + 'v8.9.85/g7-davos-patch-v8985.json'));
    if (!res.ok) throw new Error('7. sınıf Davos v8.9.85 paketi yüklenemedi.');
    const patchPkg = await res.json();
    const qMap = new Map(data.allQuestions.map(q => [q.id, q]));
    const draft = data.grade7VisualDraft;
    const newArchive = new Set(draft?.archive || []);
    const newExclusions = draft?.exclusions || new Map();

    for (const spec of (patchPkg.superseding_questions || [])) {
        const oldQ = qMap.get(spec.supersedes);
        if (!oldQ || qMap.has(spec.id)) continue;
        const cloned = structuredClone(oldQ);
        cloned.id = spec.id;
        cloned.supersedes = spec.supersedes;
        if (spec.title) cloned.title = spec.title;
        if (spec.stem) cloned.stem = spec.stem;
        if (spec.sample_answer) cloned.sample_answer = spec.sample_answer;
        if (spec.drop_visual) {
            delete cloned.visual;
        } else if (spec.visual) {
            cloned.visual = spec.visual;
        }
        if (spec.rubrics) {
            const ptsKeys = Object.keys(spec.rubrics).map(Number).filter(n => n > 0).sort((a, b) => a - b);
            cloned.allowed_points = oldQ.allowed_points && oldQ.allowed_points.every(p => spec.rubrics[String(p)])
                ? [...oldQ.allowed_points]
                : ptsKeys;
            cloned.rubrics = Object.fromEntries(Object.entries(spec.rubrics).map(([points, criteria]) =>
                [points, criteria.map(criterion => ({
                    ...criterion,
                    return_card_ids: [...(cloned.return_card_ids || [])]
                }))]));
            cloned.rubric = cloned.rubrics[String(cloned.allowed_points[0])];
            delete cloned.answer_visual;
            delete cloned.accepted_alternatives;
        }
        data.allQuestions.push(cloned);
        qMap.set(cloned.id, cloned);
        newArchive.add(spec.supersedes);

        if (newExclusions.has(spec.supersedes)) {
            for (const other of [...newExclusions.get(spec.supersedes)]) {
                if (other === spec.id || other === spec.supersedes) continue;
                for (const [a, b] of [[spec.id, other], [other, spec.id]]) {
                    if (!newExclusions.has(a)) newExclusions.set(a, new Set());
                    newExclusions.get(a).add(b);
                }
            }
        }
        for (const [a, b] of [[spec.id, spec.supersedes], [spec.supersedes, spec.id]]) {
            if (!newExclusions.has(a)) newExclusions.set(a, new Set());
            newExclusions.get(a).add(b);
        }
    }
    for (const [a, b] of (patchPkg.extra_exclusions || [])) {
        for (const [x, y] of [[a, b], [b, a]]) {
            if (!newExclusions.has(x)) newExclusions.set(x, new Set());
            newExclusions.get(x).add(y);
        }
    }
    if (draft) {
        draft.archive = newArchive;
        draft.exclusions = newExclusions;
    }

    // Fix FB.7.1.1 empty Yanlış Bilinen/Doğrusu card (normalize string watchout) + add MEB p.28 Nüzhet contribution
    const compList = data.comprehensiveV3?.outcomes || [];
    const o711 = compList.find(doc => doc && doc.outcome_id === 'FB.7.1.1');
    if (o711) {
        if (Array.isArray(o711.exam_watchouts)) {
            const validPairs = o711.exam_watchouts.filter(w => w && typeof w === 'object' && w.trap && w.truth);
            const hasSpaceUse = validPairs.some(w => String(w.trap).includes('yalnız uzayı incelemeye'));
            if (!hasSpaceUse) {
                validPairs.unshift({
                    trap: 'Uzay teknolojileri yalnız uzayı incelemeye yarar.',
                    truth: 'Yapay uydu verileri haberleşme, konum belirleme ve hava tahmininde de kullanılır.'
                });
            }
            o711.exam_watchouts = validPairs;
        }
        if (Array.isArray(o711.sections)) {
            const replaceNuzhet = (str) => typeof str === 'string' && str.includes('ilk kadın astronomumuz Prof. Dr. Nüzhet Gökdoğan') && !str.includes('gözlemevi kurulmasına')
                ? str.replace(
                    'ilk kadın astronomumuz Prof. Dr. Nüzhet Gökdoğan',
                    'Türkiye Cumhuriyeti’nin ilk kadın astronomu Prof. Dr. Nüzhet Toydemir Gökdoğan, İstanbul Üniversitesi’nde modern bir gözlemevi kurulmasına katkı sağlamış ve Türk Astronomi Derneği’nin kuruluşunda yer almıştır'
                )
                : str;
            for (const sec of o711.sections) {
                if (!sec) continue;
                if (Array.isArray(sec.paragraphs)) sec.paragraphs = sec.paragraphs.map(replaceNuzhet);
                for (const arrKey of ['info_cards', 'cards', 'items', 'blocks', 'callouts']) {
                    if (Array.isArray(sec[arrKey])) {
                        for (const item of sec[arrKey]) {
                            if (item && typeof item.text === 'string') item.text = replaceNuzhet(item.text);
                            if (item && typeof item.description === 'string') item.description = replaceNuzhet(item.description);
                        }
                    }
                }
            }
        }
    }
    await loadGrade7DavosV8987(data, base);
}

async function loadGrade7DavosV8987(data, base) {
    const res = await fetchExamPackage(appendAssetVersion(base + 'v8.9.87/g7-davos-patch-v8987.json'));
    if (!res.ok) throw new Error('7. sınıf Davos v8.9.87 paketi yüklenemedi.');
    const patchPkg = await res.json();
    const qMap = new Map(data.allQuestions.map(q => [q.id, q]));
    const draft = data.grade7VisualDraft;
    const newArchive = new Set(draft?.archive || []);
    const newExclusions = draft?.exclusions || new Map();
    const replaced = new Set(data.replacedQuestionIds || []);

    for (const q of (patchPkg.questions || [])) {
        const oldQ = qMap.get(q.supersedes);
        if (!oldQ || qMap.has(q.id)) continue;
        const rCards = (q.return_card_ids && q.return_card_ids.length) ? q.return_card_ids : [...(oldQ.return_card_ids || oldQ.rubric?.[0]?.return_card_ids || [])];
        const rubrics = q.rubrics ? Object.fromEntries(Object.entries(q.rubrics).map(([pts, list]) => [
            pts, list.map(c => ({ ...c, return_card_ids: (c.return_card_ids && c.return_card_ids.length) ? c.return_card_ids : [...rCards] }))
        ])) : q.rubrics;
        const next = {
            ...q,
            grade: 7,
            exam: oldQ.exam,
            unit_id: oldQ.unit_id,
            assetBase: q.assetBase || base,
            return_card_ids: [...rCards],
            rubrics,
            rubric: rubrics ? rubrics[String((q.allowed_points || [10])[0])] : q.rubric
        };
        data.allQuestions.push(next);
        qMap.set(next.id, next);
        newArchive.add(q.supersedes);
        replaced.add(q.supersedes);

        if (newExclusions.has(q.supersedes)) {
            for (const other of [...newExclusions.get(q.supersedes)]) {
                if (other === q.id || other === q.supersedes) continue;
                for (const [a, b] of [[q.id, other], [other, q.id]]) {
                    if (!newExclusions.has(a)) newExclusions.set(a, new Set());
                    newExclusions.get(a).add(b);
                }
            }
        }
        for (const [a, b] of [[q.id, q.supersedes], [q.supersedes, q.id]]) {
            if (!newExclusions.has(a)) newExclusions.set(a, new Set());
            newExclusions.get(a).add(b);
        }
    }
    for (const [a, b] of (patchPkg.extra_exclusions || [])) {
        for (const [x, y] of [[a, b], [b, a]]) {
            if (!newExclusions.has(x)) newExclusions.set(x, new Set());
            newExclusions.get(x).add(y);
            const qObj = qMap.get(x);
            if (qObj) qObj.incompatible_with = Array.from(new Set([...(qObj.incompatible_with || []), y]));
        }
    }
    if (draft) {
        draft.archive = newArchive;
        draft.exclusions = newExclusions;
    }
    data.replacedQuestionIds = replaced;

    // Attach clean approx-5x toner-friendly constellation SVG to FB.7.1.4 Takımyıldızlar section in BOTH comp714 AND draft.section_visuals (so getActiveComprehensiveOutcomes renders it!)
    const comp714 = (data.comprehensiveV3?.outcomes || []).find(doc => doc && doc.outcome_id === 'FB.7.1.4');
    if (comp714 && Array.isArray(comp714.sections)) {
        const secTakimIdx = comp714.sections.findIndex(s => /takımyıldız|kutup|yön bulma/i.test((s.heading || s.title || '')));
        if (secTakimIdx >= 0) {
            const constellationVis = {
                kind: 'image',
                visual_type: 'illustration',
                asset: 'assets/v8987/g7-714-constellations-5x-dark.svg',
                print_asset: 'assets/v8987/g7-714-constellations-5x-paper.svg',
                assetBase: base,
                caption: 'Büyük Ayı’nın ön kenarının yaklaşık 5 katı (5×) uzatılmasıyla Kutup Yıldızı (kuzey yönü) bulunur.',
                alt: 'Büyük Ayı takımyıldızının ön kenarının yaklaşık 5 katı uzatılmasıyla Kutup Yıldızı’nı gösteren şema.',
                fit: 'contain'
            };
            comp714.sections[secTakimIdx].visual = constellationVis;
            if (draft?.section_visuals && Array.isArray(draft.section_visuals['FB.7.1.4'])) {
                draft.section_visuals['FB.7.1.4'][secTakimIdx] = constellationVis;
            }
        }
    }
    // Restore approved uydu görevleri illustration ONLY at FB.7.1.1 section index 1 (was null; 734 untouched)
    if (draft?.section_visuals && Array.isArray(draft.section_visuals['FB.7.1.1']) && draft.section_visuals['FB.7.1.1'][1] == null) {
        draft.section_visuals['FB.7.1.1'][1] = {
            kind: 'image',
            visual_type: 'illustration',
            asset: 'assets/illu-uydular-gorevler.jpg',
            print_asset: 'assets/illu-uydular-gorevler.jpg',
            assetBase: base,
            caption: 'Yapay uydular haberleşme, gözlem, meteoroloji ve bilimsel araştırma gibi farklı görevlerde kullanılır.',
            alt: 'Haberleşme, gözlem ve meteoroloji görevli yapay uydular illüstrasyonu.',
            fit: 'contain'
        };
    }

    // Ensure FB.7.1.2 source badge includes s.29 (s.24–29) and FB.7.3.7 study-only comprehensive section includes tobacco/Yeşilay
    const allCompDocs87 = [...(data.comprehensiveV3?.outcomes || []), ...(data.comprehensiveV3?.study_only_outcomes || [])];
    for (const doc of allCompDocs87) {
        if (doc && doc.outcome_id === 'FB.7.1.2' && typeof doc.book_pages === 'string') {
            doc.book_pages = doc.book_pages.replace(/24\s*[–-]\s*27/g, '24–29');
        }
    }
    const vis734 = {
        kind: 'image', visual_type: 'illustration',
        asset: 'assets/v8987/g7-734-donation-path-dark.svg',
        print_asset: 'assets/v8987/g7-734-donation-path-paper.svg',
        assetBase: base,
        caption: 'Kan bağışında kanın gönüllü bağışçıdan ihtiyaç sahibine ulaşma yolu.',
        alt: 'Gönüllü bağışçı, kan merkezi, hastane ve ihtiyaç sahibi arasındaki akışı gösteren şema.',
        fit: 'contain'
    };
    const is734Asset = v => v && /734-/.test(String(v.asset || v.src || '')) && !/g7-734-donation-path/.test(String(v.asset || ''));
    const comp734 = allCompDocs87.find(doc => doc && doc.outcome_id === 'FB.7.3.4');
    if (comp734 && Array.isArray(comp734.sections)) {
        comp734.sections.forEach((s, i) => { if (i === 0) s.visual = { ...vis734 }; else if (is734Asset(s.visual)) s.visual = null; });
    }
    const donationSection = comp734?.sections?.[0];
    if (donationSection) {
        const teachingTable = {
            caption: 'Kurmaca hastane kayıtları',
            headers: ['Hafta', 'Kan ihtiyacı', 'Ulaştırılan miktar'],
            rows: [
                ['Birinci hafta', 'Yüksek', 'Yüksek'],
                ['İkinci hafta', 'Orta', 'Düşük']
            ]
        };
        donationSection.table = teachingTable;
        if (draft?.section_tables) draft.section_tables[donationSection.id] = teachingTable;
    }
    if (draft?.section_visuals && Array.isArray(draft.section_visuals['FB.7.3.4'])) {
        const arr = draft.section_visuals['FB.7.3.4'];
        for (let i = 0; i < arr.length; i++) { if (i === 0) arr[i] = { ...vis734 }; else if (is734Asset(arr[i])) arr[i] = null; }
        if (draft.section_additional) {
            for (const s of (comp734?.sections || [])) { if (is734Asset(draft.section_additional[s.id])) delete draft.section_additional[s.id]; }
        }
    }
    const qs734 = data.quickSummaries?.['FB.7.3.4'];
    if (qs734 && Array.isArray(qs734.visuals) && qs734.visuals.length) qs734.visuals = [{ ...vis734 }];
    const comp737 = allCompDocs87.find(doc => doc && doc.outcome_id === 'FB.7.3.7');
    if (comp737 && Array.isArray(comp737.sections) && !comp737.sections.some(s => /YEDAM|Yeşilay Desteği/i.test(s.heading || ''))) {
        comp737.sections.push({
            heading: 'Tütün Ürünlerinden Korunma, Bağımlılığın Etkileri ve Yeşilay Desteği (MEB s.125–126)',
            paragraphs: [
                'Tütün ürünleri ve zararlı maddelerden uzak durmak akciğer ve solunum yollarının sağlığını korumanın temel adımıdır. Madde bağımlılığı yalnızca fiziksel sağlığı değil, ruhsal dengeyi ve aile–okul içi sosyal ilişkileri de olumsuz etkiler.',
                'Korunma ve bırakma sürecinde Yeşilay Danışmanlık Merkezleri (YEDAM) ile Sağlık Bakanlığı ve Millî Eğitim Bakanlığı rehberlik birimleri bilimsel danışmanlık ve ücretsiz destek sağlar.'
            ]
        });
    }
    applyGrade7StudyOnlyVisuals8987(data, base);
}

function applyGrade7StudyOnlyVisuals8987(data, base) {
    const image = (file, caption, printFile = file) => ({
        kind: 'image',
        visual_type: 'illustration',
        asset: file.startsWith('FenUpX-G12') ? 'assets/v8.9.148/' + file : 'assets/v8987/g7-study-' + file,
        print_asset: printFile.startsWith('FenUpX-G12') ? 'assets/v8.9.148/' + printFile : 'assets/v8987/g7-study-' + printFile,
        assetBase: base,
        caption,
        alt: caption,
        fit: 'contain'
    });
    const visuals = {
        'FB.7.3.2': {
            quick: image('FenUpX-G122-732-meal.jpeg', 'Dengeli bir öğünde su ve çeşitli besinler.'),
            deep: image('FenUpX-G122-732-movement.jpeg', 'Birlikte hareket etmek, düzenli hareket alışkanlığını destekler.')
        },
        'FB.7.3.5': {
            quick: image('FenUpX-G120-735-heart-health.jpeg', 'Düzenli hareket ve dengeli beslenme dolaşım sağlığını destekler.'),
            deep: image('FenUpX-G121-735-activity.jpeg', 'Birlikte yapılan yaşa uygun egzersiz.')
        },
        'FB.7.3.7': {
            quick: image('FenUpX-G122-737-outdoors.jpeg', 'Açık ve temiz havada birlikte egzersiz.'),
            deep: image('FenUpX-G122-737-support.jpeg', 'Bir gencin sağlık uzmanıyla destek görüşmesi.')
        },
        'FB.7.3.8': {
            quick: image('738-flow-dark.svg', 'İdrarın izlediği yol: böbrekler, üreterler, mesane ve üretra.', '738-flow-paper.svg'),
            deep: image('738-anatomy-dark.svg', 'Her böbrekten bir üreter mesaneye uzanır. Mesaneden tek üretra çıkar.', '738-anatomy-paper.svg'),
            supporting: image('FenUpX-G121-738-liver.jpeg', 'Boşaltıma yardımcı yapılardan biri olan karaciğer.')
        },
        'FB.7.3.9': {
            quick: image('FenUpX-G120-739-water-health.jpeg', 'Gün içinde yeterli su içmek boşaltım sistemi sağlığını destekler.'),
            deep: image('FenUpX-G121-739-hygiene.jpeg', 'Kişisel temizlik, sağlıklı yaşam alışkanlıklarından biridir.')
        }
    };
    for (const doc of data.comprehensiveV3?.study_only_outcomes || []) {
        const pair = visuals[doc.outcome_id];
        if (!pair) continue;
        const summary = data.quickSummaries?.[doc.outcome_id];
        if (summary) summary.visuals = [pair.quick];
        const section = doc.sections[0];
        if (!section) continue;
        section.visual = pair.deep;
        if (pair.supporting) section.secondary_illustration = pair.supporting;
    }
}

async function loadGrade6SecondExam(data, base) {
    const prefix = 'data/exam/grade-6/1d2y/v8.9.65/';
    const files = await Promise.all(['questions.json', 'study-v89155.json', 'scenarios.json'].map(async filename => {
        const response = await fetchExamPackage(prefix + filename);
        if (!response.ok) throw new Error('6. sınıf ikinci yazılı paketi eksik.');
        return response.json();
    })).catch(() => null);
    if (!files) return;
    const [bank, teaching, {scenarios}] = files;
    const exam = { ...bank, scenarios };
    const knownIds = new Set(data.allQuestions.map(q => q.id));
    if (!validSecondExam(exam, teaching, knownIds, {
        grade: 6, questionCount: 80, outcomeCount: 10, studyCount: 1
    })) return;
    const eligible = [...data.allQuestions.filter(q => !data.replacedQuestionIds.has(q.id) && !q.study_only), ...exam.questions];
    if (!scenarios.every(scenario => scenario.allocation.every(row =>
        eligible.filter(q => q.outcome_id === row.outcome_id).length >= row.count))) return;
    installSecondExam(data, exam, teaching, base, 6);
}

async function loadGrade6Rev92Questions(data, base) {
    const g6Base = 'data/exam/grade-6/';
    const res = await fetchExamPackage(appendAssetVersion(g6Base + 'v8.9.75/g6-questions-rev92.json'));
    if (!res.ok) throw new Error('6. sınıf Rev92 soru havuzu yüklenemedi.');
    const pkg = await res.json();
    if (!Array.isArray(pkg.questions) || pkg.questions.length !== 55) {
        throw new Error('6. sınıf Rev92 soru havuzu eksik (55 soru bekleniyor).');
    }
    const existingIds = new Set(data.allQuestions.map(q => q.id));
    for (const q of pkg.questions) {
        if (!q.id || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
            !q.allowed_points.every(pts => recordedCriteria(q, pts)) || !Array.isArray(q.return_card_ids) || !q.return_card_ids.length) {
            throw new Error('6. sınıf Rev92 sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
        }
        if (existingIds.has(q.id)) {
            throw new Error('6. sınıf Rev92 soru kimliği çakışıyor: ' + q.id);
        }
    }
    // Preserve all 164 historical questions in data.allQuestions; archive superseded/inactive ones via replacedQuestionIds
    const replaced = new Set(data.replacedQuestionIds || []);
    for (const aid of (pkg.archived_question_ids || [])) replaced.add(aid);
    data.replacedQuestionIds = replaced;

    // Apply symmetric mutual exclusions onto retained historical questions
    const retEx = pkg.retained_exclusions || {};
    data.allQuestions = data.allQuestions.map(q => {
        const extra = retEx[q.id];
        if (!extra || !extra.length) return q;
        const merged = Array.from(new Set([...(q.incompatible_with || []), ...extra]));
        return { ...q, incompatible_with: merged };
    });

    // Append all 55 full-content Rev92 questions
    data.allQuestions.push(...pkg.questions.map(q => ({ ...q, assetBase: q.assetBase || g6Base, grade: 6 })));
    data.rev92PoolVersion = pkg.version;
    await loadGrade6DavosQuestions(data);
}

async function loadGrade6DavosQuestions(data) {
    const g6Base = 'data/exam/grade-6/';
    const res = await fetchExamPackage(appendAssetVersion(g6Base + 'v8.9.77/g6-questions-davos-v8977.json'));
    if (!res.ok) throw new Error('6. sınıf Davos soru paketi yüklenemedi.');
    const pkg = await res.json();
    const news = Array.isArray(pkg.questions) ? pkg.questions : [];
    const existingIds = new Set(data.allQuestions.map(q => q.id));
    for (const q of news) {
        if (!q.id || !q.supersedes || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
            !q.allowed_points.every(pts => recordedCriteria(q, pts))) {
            throw new Error('6. sınıf Davos sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
        }
        if (existingIds.has(q.id)) throw new Error('6. sınıf Davos soru kimliği çakışıyor: ' + q.id);
        if (!existingIds.has(q.supersedes)) throw new Error('6. sınıf Davos eski soru bulunamadı: ' + q.supersedes);
    }
    const supersededBy = new Map(news.map(q => [q.supersedes, q.id]));
    const byId = new Map(data.allQuestions.map(q => [q.id, q]));
    const replaced = new Set(data.replacedQuestionIds || []);
    // Symmetric exclusions: new ID inherits every exclusion of the old ID (both directions).
    const incomingEx = new Map();
    for (const q of news) {
        const old = byId.get(q.supersedes);
        const set = new Set(q.incompatible_with || []);
        for (const x of (old?.incompatible_with || [])) set.add(x);
        for (const other of data.allQuestions) {
            if ((other.incompatible_with || []).includes(q.supersedes)) set.add(other.id);
        }
        const mapped = new Set();
        for (const x of set) {
            const target = supersededBy.get(x) || x;
            if (target !== q.id && target !== q.supersedes && !replaced.has(target) && !supersededBy.has(target)) mapped.add(target);
        }
        q.incompatible_with = Array.from(mapped);
        for (const x of mapped) {
            if (!incomingEx.has(x)) incomingEx.set(x, new Set());
            incomingEx.get(x).add(q.id);
        }
    }
    // Archive the superseded roots (kept in allQuestions for historical reopen).
    for (const id of supersededBy.keys()) replaced.add(id);
    data.replacedQuestionIds = replaced;
    data.allQuestions = data.allQuestions.map(q => {
        const extra = incomingEx.get(q.id);
        if (!extra || !extra.size) return q;
        return { ...q, incompatible_with: Array.from(new Set([...(q.incompatible_with || []), ...extra])) };
    });
    // New-vs-new symmetry
    const newIds = new Set(news.map(q => q.id));
    for (const q of news) {
        for (const x of q.incompatible_with) {
            if (newIds.has(x)) {
                const o = news.find(n => n.id === x);
                if (!o.incompatible_with.includes(q.id)) o.incompatible_with.push(q.id);
            }
        }
    }
    data.allQuestions.push(...news.map(q => ({ ...q, assetBase: q.assetBase || g6Base, grade: 6 })));
    data.davosPoolVersion = pkg.version;
    await loadGrade6DavosV8984Questions(data);
}

async function loadGrade6DavosV8984Questions(data) {
    const g6Base = 'data/exam/grade-6/';
    const res = await fetchExamPackage(appendAssetVersion(g6Base + 'v8.9.84/g6-questions-davos-v8984.json'));
    if (!res.ok) throw new Error('6. sınıf Davos 8.9.84 soru paketi yüklenemedi.');
    const pkg = await res.json();
    const news = Array.isArray(pkg.questions) ? pkg.questions : [];
    const existingIds = new Set(data.allQuestions.map(q => q.id));
    for (const q of news) {
        if (!q.id || !q.supersedes || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
            !q.allowed_points.every(pts => recordedCriteria(q, pts))) {
            throw new Error('6. sınıf Davos 8.9.84 sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
        }
        if (existingIds.has(q.id)) throw new Error('6. sınıf Davos 8.9.84 soru kimliği çakışıyor: ' + q.id);
        if (!existingIds.has(q.supersedes)) throw new Error('6. sınıf Davos 8.9.84 eski soru bulunamadı: ' + q.supersedes);
    }
    const supersededBy = new Map(news.map(q => [q.supersedes, q.id]));
    const byId = new Map(data.allQuestions.map(q => [q.id, q]));
    const replaced = new Set(data.replacedQuestionIds || []);
    const incomingEx = new Map();
    for (const q of news) {
        const old = byId.get(q.supersedes);
        const set = new Set(q.incompatible_with || []);
        for (const x of (old?.incompatible_with || [])) set.add(x);
        for (const other of data.allQuestions) {
            if ((other.incompatible_with || []).includes(q.supersedes)) set.add(other.id);
        }
        const mapped = new Set();
        for (const x of set) {
            const target = supersededBy.get(x) || x;
            if (target !== q.id && target !== q.supersedes && !replaced.has(target) && !supersededBy.has(target)) mapped.add(target);
        }
        q.incompatible_with = Array.from(mapped);
        for (const x of mapped) {
            if (!incomingEx.has(x)) incomingEx.set(x, new Set());
            incomingEx.get(x).add(q.id);
        }
    }
    for (const id of supersededBy.keys()) replaced.add(id);
    data.replacedQuestionIds = replaced;

    // Retained symmetric cross-leakage exclusions + neutral alt_patches
    const retEx = pkg.retained_exclusions || {};
    for (const [id, list] of Object.entries(retEx)) {
        const srcId = supersededBy.get(id) || id;
        for (const rawTarget of (list || [])) {
            const tgtId = supersededBy.get(rawTarget) || rawTarget;
            if (srcId === tgtId) continue;
            if (!incomingEx.has(srcId)) incomingEx.set(srcId, new Set());
            incomingEx.get(srcId).add(tgtId);
            if (!incomingEx.has(tgtId)) incomingEx.set(tgtId, new Set());
            incomingEx.get(tgtId).add(srcId);
        }
    }
    const altPatches = pkg.alt_patches || {};

    data.allQuestions = data.allQuestions.map(q => {
        const extra = incomingEx.get(q.id);
        const newAlt = altPatches[q.id];
        if ((!extra || !extra.size) && !newAlt) return q;
        const next = { ...q };
        if (extra && extra.size) {
            next.incompatible_with = Array.from(new Set([...(q.incompatible_with || []), ...extra]));
        }
        if (newAlt && next.visual) {
            next.visual = { ...next.visual, alt: newAlt };
        }
        return next;
    });
    const newIds = new Set(news.map(q => q.id));
    for (const q of news) {
        const extra = incomingEx.get(q.id);
        if (extra && extra.size) {
            q.incompatible_with = Array.from(new Set([...(q.incompatible_with || []), ...extra]));
        }
        for (const x of q.incompatible_with) {
            if (newIds.has(x)) {
                const o = news.find(n => n.id === x);
                if (o && !o.incompatible_with.includes(q.id)) o.incompatible_with.push(q.id);
            }
        }
    }
    data.allQuestions.push(...news.map(q => ({ ...q, assetBase: q.assetBase || g6Base, grade: 6 })));
    data.davosPoolVersion = pkg.version;
    await loadGrade6DavosV8987Questions(data);
}

async function loadGrade6DavosV8987Questions(data) {
    const g6Base = 'data/exam/grade-6/';
    const res = await fetchExamPackage(appendAssetVersion(g6Base + 'v8.9.87/g6-questions-davos-v8987.json'));
    if (!res.ok) throw new Error('6. sınıf Davos 8.9.87 soru paketi yüklenemedi.');
    const pkg = await res.json();
    const news = Array.isArray(pkg.questions) ? pkg.questions : [];
    const existingIds = new Set(data.allQuestions.map(q => q.id));
    for (const q of news) {
        if (!q.id || !q.supersedes || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
            !q.allowed_points.every(pts => recordedCriteria(q, pts))) {
            throw new Error('6. sınıf Davos 8.9.87 sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
        }
        if (existingIds.has(q.id)) throw new Error('6. sınıf Davos 8.9.87 soru kimliği çakışıyor: ' + q.id);
        if (!existingIds.has(q.supersedes)) throw new Error('6. sınıf Davos 8.9.87 eski soru bulunamadı: ' + q.supersedes);
    }
    const supersededBy = new Map(news.map(q => [q.supersedes, q.id]));
    const byId = new Map(data.allQuestions.map(q => [q.id, q]));
    const replaced = new Set(data.replacedQuestionIds || []);
    const incomingEx = new Map();
    for (const q of news) {
        const old = byId.get(q.supersedes);
        const set = new Set(q.incompatible_with || []);
        for (const x of (old?.incompatible_with || [])) set.add(x);
        for (const other of data.allQuestions) {
            if ((other.incompatible_with || []).includes(q.supersedes)) set.add(other.id);
        }
        const mapped = new Set();
        for (const x of set) {
            const target = supersededBy.get(x) || x;
            if (target !== q.id && target !== q.supersedes && !replaced.has(target) && !supersededBy.has(target)) mapped.add(target);
        }
        q.incompatible_with = Array.from(mapped);
        for (const x of mapped) {
            if (!incomingEx.has(x)) incomingEx.set(x, new Set());
            incomingEx.get(x).add(q.id);
        }
    }
    for (const id of supersededBy.keys()) replaced.add(id);
    data.replacedQuestionIds = replaced;

    const retEx = pkg.retained_exclusions || {};
    for (const [id, list] of Object.entries(retEx)) {
        const srcId = supersededBy.get(id) || id;
        for (const rawTarget of (list || [])) {
            const tgtId = supersededBy.get(rawTarget) || rawTarget;
            if (srcId === tgtId) continue;
            if (!incomingEx.has(srcId)) incomingEx.set(srcId, new Set());
            incomingEx.get(srcId).add(tgtId);
            if (!incomingEx.has(tgtId)) incomingEx.set(tgtId, new Set());
            incomingEx.get(tgtId).add(srcId);
        }
    }

    data.allQuestions = data.allQuestions.map(q => {
        const extra = incomingEx.get(q.id);
        if (!extra || !extra.size) return q;
        return { ...q, incompatible_with: Array.from(new Set([...(q.incompatible_with || []), ...extra])) };
    });
    const newIds = new Set(news.map(q => q.id));
    for (const q of news) {
        const extra = incomingEx.get(q.id);
        if (extra && extra.size) {
            q.incompatible_with = Array.from(new Set([...(q.incompatible_with || []), ...extra]));
        }
        for (const x of q.incompatible_with) {
            if (newIds.has(x)) {
                const o = news.find(n => n.id === x);
                if (o && !o.incompatible_with.includes(q.id)) o.incompatible_with.push(q.id);
            }
        }
    }
    data.allQuestions.push(...news.map(q => ({ ...q, assetBase: q.assetBase || g6Base, grade: 6 })));
    data.davosPoolVersion = pkg.version;
}

async function loadGrade5StudyV8980(data) {
    const g5Base = 'data/exam/grade-5/';
    const [qRes, dRes] = await Promise.all([
        fetchExamPackage(appendAssetVersion(g5Base + 'v8.9.88/g5-quick-v89154.json')),
        fetchExamPackage(appendAssetVersion(g5Base + 'v8.9.88/g5-deep-v89155.json'))
    ]);
    if (!qRes.ok || !dRes.ok) return;
    const quickPkg = await qRes.json();
    const deepPkg = await dRes.json();

    const toVisualObj = (v) => v ? {
        kind: 'image',
        visual_type: 'illustration',
        asset: v.asset,
        print_asset: v.print_asset || null,
        assetBase: g5Base,
        caption: v.caption || '',
        alt: v.caption || '',
        fit: v.fit || 'contain'
    } : null;

    const splitSentences = (txt) => {
        const rawParts = String(txt || '').trim().split(/(?<=[.!?])\s+/).map(p => p.trim()).filter(Boolean);
        const bullets = [];
        for (const part of rawParts) {
            if (!bullets.length) { bullets.push(part); continue; }
            const prev = bullets[bullets.length - 1];
            const prevOrdinal = /(?:^|[\s(])\d+\.$/.test(prev);
            const prevAbbrev = /(?:^|[\s(])(ör|vb|vs|dk|sn|dr|prof|bkz|yak|s|m)\.$/i.test(prev);
            const nextCont = /^[a-zçğıöşü,;:)]/.test(part);
            if (prevOrdinal || prevAbbrev || nextCont) bullets[bullets.length - 1] = prev + ' ' + part;
            else bullets.push(part);
        }
        return bullets;
    };

    const quickSummaries = { ...(data.quickSummaries || {}) };
    const existingCardIds = new Set((data.allCards || []).map(c => c.id));
    const existingOutcomeIds = new Set((data.allOutcomes || []).map(o => o.id));
    if (!Array.isArray(data.allCards)) data.allCards = [];
    if (!Array.isArray(data.allOutcomes)) data.allOutcomes = [];

    for (const entry of (quickPkg.outcomes || [])) {
        const oid = entry.outcome_id;
        const bullets = splitSentences(entry.quick_text);
        const visuals = Array.isArray(entry.visuals) ? entry.visuals.map(v => ({ ...v, assetBase: g5Base })) : [];
        quickSummaries[oid] = {
            title: entry.title,
            study_only: Boolean(entry.study_only),
            bullets,
            visuals,
            legacy_return_ids: Array.isArray(entry.historical_card_ids) ? entry.historical_card_ids : []
        };
        if (!existingOutcomeIds.has(oid)) {
            data.allOutcomes.push({ id: oid, title: entry.title, short_title: entry.title });
            existingOutcomeIds.add(oid);
        } else {
            data.allOutcomes = data.allOutcomes.map(o => o.id === oid ? { ...o, title: entry.title, short_title: entry.title } : o);
        }
        // Register all 21 new return card IDs (and any missing card IDs) preserving all 37 historical V1 cards
        let seq = 1;
        for (const cid of (entry.historical_card_ids || [])) {
            if (!existingCardIds.has(cid)) {
                data.allCards.push({
                    id: cid,
                    outcome_id: oid,
                    sequence: seq,
                    title: entry.title,
                    eyebrow: 'ÖĞRENME ÇIKTISI · KONU ÖZETİ',
                    topics: bullets,
                    ...(visuals[0] ? { visual: toVisualObj(visuals[0]) } : {})
                });
                existingCardIds.add(cid);
            }
            seq++;
        }
    }
    data.quickSummaries = quickSummaries;

    const outcomes = [];
    const studyOnly = [];
    for (const [oid, entry] of Object.entries(deepPkg.outcomes || {})) {
        const builtSections = (entry.sections || []).map((s, idx) => ({
            id: `${oid.toLowerCase().replace(/\./g, '')}-sec-${idx + 1}`,
            heading: s.heading,
            paragraphs: Array.isArray(s.paragraphs) ? [...s.paragraphs] : [s.body || ''],
            ...(s.table ? { table: s.table } : {}),
            ...(s.visual ? { visual: toVisualObj(s.visual) } : {})
        }));
        const doc = {
            outcome_id: oid,
            short_title: entry.title,
            title: entry.title,
            hero_summary: entry.summary || '',
            summary: entry.summary || '',
            study_only: Boolean(entry.study_only),
            exam: oid === 'FB.5.2.2' ? 2 : 1,
            roadmap: builtSections.map((s, idx) => ({ id: s.id, step: idx + 1, label: s.heading })),
            sections: builtSections,
            comparison_tables: [],
            visuals: builtSections.map(s => s.visual).filter(Boolean)
        };
        if (entry.study_only) studyOnly.push(doc);
        else outcomes.push(doc);
    }
    data.comprehensiveV3 = { outcomes, study_only_outcomes: studyOnly };
    data.grade5StudyV8980Loaded = true;
}

async function loadGrade6StudyRev93(data, base) {
    const g6Base = 'data/exam/grade-6/';
    const [qRes, dRes] = await Promise.all([
        fetchExamPackage(appendAssetVersion(g6Base + 'v8.9.87/g6-quick-v89154.json')),
        fetchExamPackage(appendAssetVersion(g6Base + 'v8.9.87/g6-deep-v89154.json'))
    ]);
    if (!qRes.ok || !dRes.ok) return;
    const quickRev = await qRes.json();
    const deepRev = await dRes.json();

    // 1. Populate all 19 Quick summaries (preserving 101 historical card IDs)
    const quickSummaries = { ...(data.quickSummaries || {}) };
    for (const entry of (quickRev.outcomes || [])) {
        const oid = entry.outcome_id;
        const rawParts = String(entry.quick_text || '')
            .trim()
            .split(/(?<=[.!?])\s+/)
            .map(p => p.trim())
            .filter(Boolean);
        const bullets = [];
        for (const part of rawParts) {
            if (!bullets.length) {
                bullets.push(part);
                continue;
            }
            const prev = bullets[bullets.length - 1];
            const prevOrdinal = /(?:^|[\s(])\d+\.$/.test(prev);
            const prevAbbrev = /(?:^|[\s(])(ör|vb|vs|dk|sn|dr|prof|bkz|yak|s|m)\.$/i.test(prev);
            const nextCont = /^[a-zçğıöşü,;:)]/.test(part);
            if (prevOrdinal || prevAbbrev || nextCont) {
                bullets[bullets.length - 1] = prev + ' ' + part;
            } else {
                bullets.push(part);
            }
        }
        quickSummaries[oid] = {
            title: entry.title,
            study_only: Boolean(entry.study_only),
            bullets,
            visuals: Array.isArray(entry.visuals) && entry.visuals.length
                ? entry.visuals.map(v => ({ ...v, assetBase: g6Base }))
                : (Array.isArray(entry.visual)
                    ? entry.visual.map(v => ({ ...v, assetBase: g6Base }))
                    : (entry.visual ? [{ ...entry.visual, assetBase: g6Base }] : [])),
            legacy_return_ids: Array.isArray(entry.historical_card_ids) ? entry.historical_card_ids : []
        };
    }
    data.quickSummaries = quickSummaries;

    // 2. Populate/replace all 19 Comprehensive bodies (8 1Y full replace with HTML tables + 11 2Y raster-clean merge)
    if (!data.comprehensiveV3) data.comprehensiveV3 = { outcomes: [], study_only_outcomes: [] };
    const existingList = [
        ...(data.comprehensiveV3.outcomes || []),
        ...(data.comprehensiveV3.study_only_outcomes || [])
    ];
    const existingByOid = new Map(existingList.map(doc => [doc.outcome_id, doc]));
    const studyOnlyOids = new Set();

    const toVisualObj = (v) => v ? {
        kind: 'image',
        visual_type: 'illustration',
        asset: v.asset,
        print_asset: v.print_asset || null,
        print_alt_pending: Boolean(v.print_alt_pending),
        assetBase: g6Base,
        caption: v.caption || '',
        alt: v.caption || '',
        fit: v.fit || 'contain'
    } : null;

    for (const [oid, entry] of Object.entries(deepRev.outcomes || {})) {
        if (entry.study_only) studyOnlyOids.add(oid);
        const doc = existingByOid.get(oid);
        if (Array.isArray(entry.sections) && entry.sections.length) {
            // Full Rev93 replacement for 1Y outcomes: drop old v8.9.64 empty directives & rasters!
            const builtSections = entry.sections.map((s, idx) => ({
                id: `${oid.toLowerCase().replace(/\./g, '')}-sec-${idx + 1}`,
                heading: s.heading,
                paragraphs: Array.isArray(s.paragraphs) ? [...s.paragraphs] : [s.body],
                ...(s.table ? { table: s.table } : {}),
                ...(entry.visuals?.[idx] ? { visual: toVisualObj(entry.visuals[idx]) } : {})
            }));
            const built = {
                ...(doc || {}),
                outcome_id: oid,
                short_title: entry.title,
                title: entry.title,
                hero_summary: entry.summary || '',
                summary: entry.summary || '',
                study_only: Boolean(entry.study_only),
                roadmap: builtSections.map((s, idx) => ({ id: s.id, step: idx + 1, label: s.heading })),
                sections: builtSections,
                comparison_tables: [],
                visuals: (entry.visuals || []).map(toVisualObj)
            };
            existingByOid.set(oid, built);
        } else if (doc) {
            // 2Y / study-only outcomes: strip old g6-1d2y-study handwritten webp rasters, deduplicate repeated paragraphs, and merge Rev93/v8.9.84 content
            const seenParas = new Set();
            const cleanSections = (Array.isArray(doc.sections) ? doc.sections : []).map((sec, idx) => {
                const copy = { ...sec };
                if (Array.isArray(copy.paragraphs)) {
                    copy.paragraphs = copy.paragraphs.filter(p => {
                        const norm = String(p || '').replace(/\s+/g, ' ').trim();
                        if (!norm || seenParas.has(norm)) return false;
                        seenParas.add(norm);
                        return true;
                    });
                }
                const isOldRaster = (v) => {
                    if (!v) return false;
                    if (typeof v.asset === 'string' && v.asset.includes('g6-1d2y-study/')) return true;
                    if (Array.isArray(v.items) && v.items.some(it => String(it?.asset || '').includes('g6-1d2y-study/'))) return true;
                    return false;
                };
                if (isOldRaster(copy.visual)) delete copy.visual;
                if (isOldRaster(copy.featured_illustration)) delete copy.featured_illustration;
                if (isOldRaster(copy.secondary_illustration)) delete copy.secondary_illustration;
                if (entry.visuals?.[idx]) {
                    copy.visual = toVisualObj(entry.visuals[idx]);
                }
                return copy;
            });
            if (Array.isArray(entry.visuals) && entry.visuals.length > cleanSections.length && cleanSections.length > 0) {
                const extraVis = entry.visuals[cleanSections.length];
                if (extraVis?.asset) {
                    const lastSec = { ...cleanSections[cleanSections.length - 1] };
                    lastSec.secondary_illustration = toVisualObj(extraVis);
                    cleanSections[cleanSections.length - 1] = lastSec;
                }
            }
            if (entry.comparison_table && cleanSections.length > 0) {
                const lastSec = { ...cleanSections[cleanSections.length - 1] };
                lastSec.table = entry.comparison_table;
                cleanSections[cleanSections.length - 1] = lastSec;
            }
            if (entry.addition_paragraph) {
                if (cleanSections.length > 0) {
                    const lastSec = { ...cleanSections[cleanSections.length - 1] };
                    const prevParas = Array.isArray(lastSec.paragraphs) ? [...lastSec.paragraphs] : [];
                    const addNorm = String(entry.addition_paragraph).replace(/\s+/g, ' ').trim();
                    if (addNorm && !seenParas.has(addNorm) && !prevParas.some(p => p.includes(addNorm.slice(0, 32)))) {
                        prevParas.push(entry.addition_paragraph);
                        seenParas.add(addNorm);
                    }
                    lastSec.paragraphs = prevParas;
                    cleanSections[cleanSections.length - 1] = lastSec;
                } else {
                    cleanSections.push({
                        id: oid.toLowerCase().replace(/\./g, '') + '-bolum-1',
                        heading: entry.title || doc.title || 'Konu Özeti',
                        paragraphs: [entry.addition_paragraph],
                        ...(entry.visuals?.[0] ? { visual: toVisualObj(entry.visuals[0]) } : {})
                    });
                }
            }
            existingByOid.set(oid, {
                ...doc,
                short_title: entry.title || doc.short_title,
                study_only: Boolean(entry.study_only),
                sections: cleanSections
            });
        } else {
            const built = {
                outcome_id: oid,
                short_title: entry.title,
                title: entry.title,
                hero_summary: entry.addition_paragraph || '',
                study_only: Boolean(entry.study_only),
                sections: [{
                    id: oid.toLowerCase().replace(/\./g, '') + '-sec-1',
                    heading: entry.title,
                    paragraphs: [entry.addition_paragraph || ''],
                    ...(entry.visuals?.[0] ? { visual: toVisualObj(entry.visuals[0]) } : {})
                }]
            };
            existingByOid.set(oid, built);
        }
    }

    const orderedOids = Object.keys(deepRev.outcomes || {});
    data.comprehensiveV3.outcomes = orderedOids
        .filter(oid => !studyOnlyOids.has(oid) && existingByOid.has(oid))
        .map(oid => existingByOid.get(oid));
    data.comprehensiveV3.study_only_outcomes = orderedOids
        .filter(oid => studyOnlyOids.has(oid) && existingByOid.has(oid))
        .map(oid => existingByOid.get(oid));
    data.grade6StudyRev93Loaded = true;
}

let oyssConfigRequest;
function getOyssConfig() {
    oyssConfigRequest ??= fetchExamPackage(appendAssetVersion('data/exam/oyss-profiles-v8988.json'))
        .then(response => {
            if (!response.ok) throw new Error('OYSS profili yüklenemedi.');
            return response.json();
        }).catch(error => {
            oyssConfigRequest = undefined;
            throw error;
        });
    return oyssConfigRequest;
}

let oyssAcademicRequest;
async function loadOyssAcademicRevision(data, grade) {
    if (data.s5VisualPilot) return;
    oyssAcademicRequest ??= fetchExamPackage(appendAssetVersion('data/exam/oyss-academic-v8988-r30-final/questions.json'))
        .then(response => {
            if (!response.ok) throw new Error('OYSS akademik katmanı yüklenemedi.');
            return response.json();
        })
        .then(json => {
            if (!Array.isArray(json?.questions)) throw new Error('OYSS akademik katmanı geçersiz.');
            return json;
        }).catch(error => {
            oyssAcademicRequest = undefined;
            throw error;
        });
    const overlay = await oyssAcademicRequest;
    const additions = overlay.questions.filter(question => question.grade === grade);
    const known = new Map(data.allQuestions.map(question => [question.id, question]));
    const replacements = new Map(additions.filter(q => q.supersedes).map(q => [q.supersedes, q.id]));
    const retired = new Set(data.replacedQuestionIds || []);
    const gradeOverrides = (overlay.overrides || []).filter(item => item.grade === grade);
    const visualOverrides = (overlay.visual_overrides || []).filter(item => item.grade === grade);
    for (const ov of [...gradeOverrides, ...visualOverrides]) {
        const base = known.get(ov.id);
        if (!base || retired.has(ov.id)) throw new Error('OYSS akademik override hedefi geçersiz: ' + ov.id);
        const merged = { ...base };
        if (typeof ov.stem === 'string') merged.stem = ov.stem;
        if (typeof ov.sample_answer === 'string') merged.sample_answer = ov.sample_answer;
        if (typeof ov.assetBase === 'string') merged.assetBase = ov.assetBase;
        if ('visual' in ov) merged.visual = ov.visual === null ? null : (base.visual ? { ...base.visual, ...ov.visual } : ov.visual);
        if ('table' in ov) merged.table = ov.table;
        if (Array.isArray(ov.rubric)) merged.rubric = ov.rubric;
        if (typeof ov.rubric_note === 'string') merged.rubric_note = ov.rubric_note;
        if (ov.rubrics && typeof ov.rubrics === 'object') merged.rubrics = ov.rubrics;
        if (Array.isArray(ov.incompatible_with)) {
            merged.incompatible_with = [...new Set([...(base.incompatible_with || []), ...ov.incompatible_with])];
        }
        if (ov.source_reference) merged.source_reference = ov.source_reference;
        if (ov.answer_space && typeof ov.answer_space === "object") merged.answer_space = { ...base.answer_space, ...ov.answer_space };
        if (typeof ov.family_id === "string") merged.family_id = ov.family_id;
        for (const field of ["assessed_facts","provided_facts"]) if (Array.isArray(ov[field])) merged[field] = [...new Set([...(merged[field] || []), ...ov[field]])];
        known.set(ov.id, merged);
    }
    for (const question of additions) {
        const previous = question.supersedes ? known.get(question.supersedes) : null;
        if (known.has(question.id) || (question.supersedes && (!previous || retired.has(question.supersedes))) ||
            !question.allowed_points?.length || !question.allowed_points.every(points => oyssCriteria(question, points))) {
            throw new Error('OYSS akademik soru kimliği veya rubriği geçersiz: ' + question.id);
        }
        if (!previous) {
            known.set(question.id, question);
            continue;
        }
        retired.add(previous.id);
        known.set(question.id, {
            ...previous, ...question,
            repeat_key: previous.repeat_key || previous.id.replace(/-V\d+-/, '-'),
            incompatible_with: [...new Set([...(previous.incompatible_with || []),
                ...(data.grade7VisualDraft?.exclusions.get(previous.id) || []), ...question.incompatible_with])]
        });
    }
    const reverse = new Map();
    for (const question of [...additions, ...gradeOverrides].filter(q => !retired.has(q.id))) {
        const current = known.get(question.id);
        const targets = (current.incompatible_with || []).map(id => replacements.get(id) || id);
        for (const id of targets) {
            if (!known.has(id)) throw new Error('OYSS akademik dışlama kimliği bilinmiyor: ' + id);
            if (retired.has(id) || data.grade7VisualDraft?.archive.has(id)) continue;
            if (!reverse.has(id)) reverse.set(id, new Set());
            reverse.get(id).add(question.id);
        }
        known.set(question.id, { ...current, incompatible_with: targets.filter(id =>
            !retired.has(id) && !data.grade7VisualDraft?.archive.has(id)) });
    }
    data.replacedQuestionIds = retired;
    data.allQuestions = [...known.values()].map(question => reverse.has(question.id)
        ? { ...question, incompatible_with: [...new Set([...(question.incompatible_with || []), ...reverse.get(question.id)])] }
        : question);
}

async function loadOyssRevision(data, grade) {
    const config = await getOyssConfig();
    data.oyssConfig = config;
    if (grade === 6) return;
    const base = grade === 5 ? 'data/exam/grade-5/' : 'data/exam/content-v6/';
    const file = grade === 5 ? 'g5-questions-davos-v8988.json' : 'g7-davos-patch-v8988.json';
    const response = await fetchExamPackage(appendAssetVersion(base + 'v8.9.88/' + file));
    if (!response.ok) throw new Error('Davos içerik düzeltmesi yüklenemedi.');
    const patch = await response.json();
    const known = new Map(data.allQuestions.map(question => [question.id, question]));
    const replacements = new Map(patch.questions.map(question => [question.supersedes, question.id]));
    const retired = new Set([...replacements.keys(), ...(patch.archive_ids || [])]);
    const pairs = [...(patch.extra_exclusions || [])];
    for (const [id, exclusions] of Object.entries(patch.retained_exclusions || {})) {
        for (const excluded of exclusions) pairs.push([id, excluded]);
    }
    for (const question of patch.questions) {
        const old = known.get(question.supersedes);
        if (!old || known.has(question.id) || !question.allowed_points?.length ||
            !question.allowed_points.every(points => oyssCriteria(question, points))) {
            throw new Error('Davos soru sürümü veya rubriği geçersiz: ' + question.id);
        }
        known.set(question.id, { ...old, ...question, grade, assetBase: question.assetBase || base });
    }
    for (const question of known.values()) {
        for (const excluded of question.incompatible_with || []) {
            if (replacements.has(question.id) || replacements.has(excluded)) pairs.push([question.id, excluded]);
        }
    }
    const exclusions = new Map();
    for (const pair of pairs) {
        const [a, b] = pair.map(id => replacements.get(id) || id);
        if (a === b) continue;
        for (const [from, to] of [[a, b], [b, a]]) {
            if (!exclusions.has(from)) exclusions.set(from, new Set());
            exclusions.get(from).add(to);
        }
    }
    data.replacedQuestionIds = new Set([...(data.replacedQuestionIds || []), ...retired]);
    data.allQuestions = [...known.values()].map(question => exclusions.has(question.id)
        ? { ...question, incompatible_with: [...new Set([...(question.incompatible_with || []), ...exclusions.get(question.id)])] }
        : question);
}

function currentOyssProfile(scenario) {
    const config = DATA?.oyssConfig;
    const key = [getActiveGrade(), getActiveExamNumber(), scenario.scenario].join(':');
    return config?.scenario_overrides[key] || config?.profiles_by_question_count[scenario.question_count];
}

function selectableOyssScenarios(examNumber = getActiveExamNumber()) {
    const scenarios = examNumber === 2 ? DATA?.secondExam?.scenarios : DATA?.scenarios;
    return (scenarios || []).filter(scenario =>
        !(getActiveGrade() === '7' && examNumber === 1 && Number(scenario.scenario) === 5));
}

function selectCurrentOyss(history = {}, random = Math.random) {
    const scenario = getActiveScenario();
    if (!selectableOyssScenarios().some(item => item.scenario === scenario.scenario)) {
        throw new Error('Bu arşiv senaryosu yeni prova için seçilemez.');
    }
    const metadata = DATA.oyssConfig.question_metadata;
    return selectOyss({
        questions: QUESTIONS.map(question => {
            const family = metadata[question.id]?.family_id || metadata[question.supersedes]?.family_id;
            return family ? { ...question, family_id: family } : question;
        }),
        scenario,
        profile: currentOyssProfile(scenario),
        historyStats: question => getQuestionHistoryStats(question, history),
        random
    });
}

async function fetchExamPackage(url) {
    const signal = AbortSignal.timeout(15000);
    const response = await fetch(url, { signal });
    if (!response.ok) return response;
    const bytes = await response.arrayBuffer();
    return new Response(bytes, { status: response.status, headers: response.headers });
}

async function loadData(revision = getActiveContentRevision(), showError = true, apply = true) {
    const owner = identity();
    const targetRev = CONTENT_PATHS[revision] ? revision : getActiveContentRevision();
    const request = apply ? requestActiveData(targetRev) : null;
    if (DATA && loadedRevision === targetRev) return true;
    try {
        const base = CONTENT_PATHS[targetRev];
        if (!base) throw new Error(`Bilinmeyen içerik sürümü: ${targetRev}`);
        if (!dataVersions.has(targetRev)) {
            dataVersions.set(targetRev, (async () => {
                const isGrade5 = (targetRev === GRADE5_CONTENT_REVISION);
                const isGrade6 = (targetRev === GRADE6_CONTENT_REVISION);
                const isStandalonePackage = isGrade5 || isGrade6;
                const pkgGradeNum = isGrade5 ? 5 : (isGrade6 ? 6 : 7);
                let data = {};
                if (isStandalonePackage) {
                    const ekRes = await fetchExamPackage(base + 'ek_icerik.json?v=' + CONTENT_V6_VERSION);
                    if (!ekRes.ok) throw new Error(`HTTP ${ekRes.status}`);
                    const ekJson = await ekRes.json();
                    data = {
                        ekContent: ekJson,
                        outcomes: ekJson.outcomes || [],
                        v6Cards: [],
                        v6Questions: [],
                        selection_policy: {}
                    };
                } else {
                    // Keep the grade 7 bundle together. Never mix in an older fallback.
                    const [pilot, credits, extra, comprehensive] = await Promise.all([
                        'pilot_7_senaryo2.json', 'GORSEL_KAYNAKLARI.json',
                        'ek_icerik-r21-davos.json', 'kapsamli_hazirlik_7_1d1y_v156.json'
                    ].map(async file => {
                        const res = await fetchExamPackage(appendAssetVersion(base + 'v8.9.62/' + file));
                        if (!res.ok) throw new Error(file + ': HTTP ' + res.status);
                        return res.json();
                    }));
                    data = pilot;
                    data.v6Cards = [...(data.cards || [])];
                    data.v6Questions = [...(data.questions || [])].map(q => ({ ...q, assetBase: base, grade: 7 }));
                    data.visualCredits = credits;
                    data.ekContent = extra;
                    data.comprehensiveV3 = comprehensive;
                }

                try {
                    const senRes = await fetchExamPackage(base + 'senaryo_kayitlari.json?v=' + CONTENT_V6_VERSION);
                    if (senRes.ok) {
                        const senJson = await senRes.json();
                        const rawScenarios = Array.isArray(senJson) ? senJson : (senJson.scenarios || []);
                        data.scenarios = rawScenarios.map(s => {
                            const scNum = s.scenario || parseInt((s.code || s.title || "").replace(/\D+/g, ''), 10) || 1;
                            const title = `Senaryo ${scNum}`;
                            const rawAlloc = s.allocation || s.distribution || [];
                            const alloc = rawAlloc.filter(x => (x.count || 0) > 0);
                            return {
                                ...s,
                                grade: isStandalonePackage ? pkgGradeNum : (s.grade || 7),
                                scenario: scNum,
                                question_count: s.question_count || s.total_questions || alloc.reduce((acc, x) => acc + (x.count || 0), 0) || 7,
                                allocation: alloc,
                                title,
                                short_title: title
                            };
                        });
                    }
                } catch (_) {}

                // Kart ve soru havuzlarını birleştir (V6 kart ve soruları değiştirilmez)
                const rawEkCards = data.ekContent?.cards;
                const ekCardsList = Array.isArray(rawEkCards) ? rawEkCards : (rawEkCards ? Object.values(rawEkCards) : []);
                const ekCards = ekCardsList.map(c => {
                    let seq = c.sequence;
                    if (typeof seq !== 'number') {
                        const m = (c.id || '').match(/K(\d+)/i);
                        seq = m ? parseInt(m[1], 10) : 0;
                    }
                    const takeaway = c.takeaway || (Array.isArray(c.body) && c.body[0]) || (Array.isArray(c.topics) && c.topics[0]) || '';
                    return {
                        ...c,
                        sequence: seq,
                        takeaway,
                        assetBase: base,
                        grade: pkgGradeNum
                    };
                });

                const rawEkQuestions = data.ekContent?.questions;
                const ekQuestionsList = Array.isArray(rawEkQuestions) ? rawEkQuestions : (rawEkQuestions ? Object.values(rawEkQuestions) : []);
                const diffMap = {
                    'KOLAY': 'easy',
                    'ORTA': 'medium',
                    'ZOR': 'hard',
                    'easy': 'easy',
                    'medium': 'medium',
                    'hard': 'hard'
                };
                const ekQuestions = ekQuestionsList.map(q => {
                    const diff = diffMap[q.difficulty] || q.difficulty?.toLowerCase() || 'medium';
                    const stem = q.stem || q.prompt || '';
                    let rubricArr = [];
                    if (Array.isArray(q.rubric)) {
                        rubricArr = q.rubric;
                    } else if (q.rubric && Array.isArray(q.rubric.criteria)) {
                        const defaultCardId = isStandalonePackage
                            ? `${(q.outcome_id || (isGrade5 ? 'FB.5.1.1' : 'FB.6.1.1')).replace(/\./g, '')}-V1-K00`
                            : (q.outcome_id === 'FB.7.1.4' ? 'FB714-V7-K00' : (q.outcome_id === 'FB.7.1.2' ? 'FB712-V6-K00' : 'FB722-V7-K00'));
                        rubricArr = q.rubric.criteria.map((c, idx) => ({
                            id: c.id || `${q.id}-R${idx + 1}`,
                            text: c.text || c.description || '',
                            points: c.points || 5,
                            weight: c.weight || c.points || 5,
                            return_card_ids: Array.isArray(c.return_card_ids) && c.return_card_ids.length > 0 ? c.return_card_ids : [defaultCardId],
                            scoring: c.scoring || {
                                full: c.text || c.description || '',
                                zero: 'Cevapta bu ölçüt karşılanmıyor.',
                                equivalent_wording_accepted: true,
                                unasked_details_are_not_required: true
                            },
                            content_revision: isGrade5 ? GRADE5_CONTENT_REVISION : (isGrade6 ? GRADE6_CONTENT_REVISION : '7.0.0')
                        }));
                    }
                    const sampleAnswer = getQuestionSampleAnswer(q);
                    const rubricPointsSum = rubricArr.reduce((s, r) => s + (Number(r.points) || 0), 0);
                    const returnCardIds = Array.isArray(q.return_card_ids) && q.return_card_ids.length > 0
                        ? q.return_card_ids
                        : Array.from(new Set(rubricArr.flatMap(r => r.return_card_ids || [])));
                    return {
                        ...q,
                        stem,
                        difficulty: diff,
                        rubric: rubricArr,
                        return_card_ids: returnCardIds,
                        sample_answer: sampleAnswer,
                        score_weight: q.score_weight || (isStandalonePackage ? (rubricPointsSum || (diff === 'hard' ? 20 : (diff === 'medium' ? 15 : 10))) : undefined),
                        max_points: q.max_points || q.points || (isStandalonePackage ? (rubricPointsSum || 10) : 10),
                        assetBase: base,
                        grade: pkgGradeNum,
                        content_revision: isGrade5 ? GRADE5_CONTENT_REVISION : (isGrade6 ? GRADE6_CONTENT_REVISION : '7.0.0')
                    };
                });

                const rawEkOutcomes = data.ekContent?.outcomes || [];
                const existingOutcomeIds = new Set((data.outcomes || []).map(o => o.id));
                const uniqueEkOutcomes = rawEkOutcomes.filter(o => !existingOutcomeIds.has(o.id));

                const diffWeight = { 'easy': 1, 'medium': 2, 'hard': 3 };
                data.allCards = [...data.v6Cards, ...ekCards].sort((a, b) => {
                    const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
                    const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
                    const diffO = (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
                    if (diffO !== 0) return diffO;
                    return (a.sequence || 0) - (b.sequence || 0);
                });
                data.allQuestions = [...data.v6Questions, ...ekQuestions].sort((a, b) => {
                    const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
                    const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
                    const diffO = (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
                    if (diffO !== 0) return diffO;
                    const dA = diffWeight[a.difficulty] || 2;
                    const dB = diffWeight[b.difficulty] || 2;
                    if (dA !== dB) return dA - dB;
                    return (a.id || '').localeCompare(b.id || '');
                });
                data.allOutcomes = [...(data.outcomes || []), ...uniqueEkOutcomes].sort((a, b) => {
                    const oA = OUTCOME_ORDER.indexOf(a.id);
                    const oB = OUTCOME_ORDER.indexOf(b.id);
                    return (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
                });

                if (isGrade5) {
                    const g5Base = 'data/exam/grade-5/';
                    const [qRes, sRes] = await Promise.all([
                        fetchExamPackage(appendAssetVersion(g5Base + 'v8.9.82/g5-questions-v8982.json')),
                        fetchExamPackage(appendAssetVersion(g5Base + 'v8.9.80/g5-scenarios-v8980.json'))
                    ]);
                    if (!qRes.ok || !sRes.ok) throw new Error('5. sınıf v8.9.80 akademik paketi yüklenemedi.');
                    const qPkg = await qRes.json();
                    const sPkg = await sRes.json();
                    const existingIds = new Set(data.allQuestions.map(q => q.id));
                    for (const q of (qPkg.questions || [])) {
                        if (!q.id || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
                            !q.allowed_points.every(pts => recordedCriteria(q, pts))) {
                            throw new Error('5. sınıf v8.9.80 sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
                        }
                        if (existingIds.has(q.id)) throw new Error('5. sınıf v8.9.80 soru kimliği çakışıyor: ' + q.id);
                    }
                    // Preserve all 54 V1 historical questions in data.allQuestions; archive them via replacedQuestionIds
                    const replaced = new Set(data.replacedQuestionIds || []);
                    for (const aid of (qPkg.archived_question_ids || [])) replaced.add(aid);
                    data.replacedQuestionIds = replaced;
                    data.questionPoolVersion = GRADE5_V8980_POOL_VERSION;
                    data.allQuestions.push(...(qPkg.questions || []).map(q => ({ ...q, assetBase: g5Base, grade: 5 })));
                    // Apply G5 Davos v8.9.86 targeted superseding overlay (preserving all .82 historical IDs)
                    const d86Res = await fetchExamPackage(appendAssetVersion(g5Base + 'v8.9.86/g5-questions-davos-v8986.json'));
                    if (!d86Res.ok) throw new Error('5. sınıf Davos v8.9.86 paketi yüklenemedi.');
                    const d86Pkg = await d86Res.json();
                    const d86News = Array.isArray(d86Pkg.questions) ? d86Pkg.questions : [];
                    const g5AllById = new Map(data.allQuestions.map(q => [q.id, q]));
                    const g5SupersededBy = new Map();
                    for (const q of d86News) {
                        if (!q.id || !q.supersedes || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
                            !q.allowed_points.every(pts => recordedCriteria(q, pts))) {
                            throw new Error('5. sınıf Davos v8.9.86 sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
                        }
                        if (g5AllById.has(q.id)) throw new Error('5. sınıf Davos v8.9.86 soru kimliği çakışıyor: ' + q.id);
                        if (!g5AllById.has(q.supersedes)) throw new Error('5. sınıf Davos v8.9.86 eski soru bulunamadı: ' + q.supersedes);
                        g5SupersededBy.set(q.supersedes, q.id);
                    }
                    const g5IncomingEx = new Map();
                    for (const q of d86News) {
                        const oldQ = g5AllById.get(q.supersedes);
                        const set = new Set(q.incompatible_with || []);
                        for (const x of (oldQ?.incompatible_with || [])) set.add(x);
                        for (const other of data.allQuestions) {
                            if ((other.incompatible_with || []).includes(q.supersedes)) set.add(other.id);
                        }
                        const mapped = new Set();
                        for (const x of set) {
                            const tgt = g5SupersededBy.get(x) || x;
                            if (tgt !== q.id && tgt !== q.supersedes && !replaced.has(tgt) && !g5SupersededBy.has(tgt)) mapped.add(tgt);
                        }
                        q.incompatible_with = Array.from(mapped);
                        for (const x of mapped) {
                            if (!g5IncomingEx.has(x)) g5IncomingEx.set(x, new Set());
                            g5IncomingEx.get(x).add(q.id);
                        }
                    }
                    for (const sid of g5SupersededBy.keys()) replaced.add(sid);
                    data.replacedQuestionIds = replaced;
                    data.allQuestions = data.allQuestions.map(q => {
                        const extra = g5IncomingEx.get(q.id);
                        if (!extra || !extra.size) return q;
                        return { ...q, incompatible_with: Array.from(new Set([...(q.incompatible_with || []), ...extra])) };
                    });
                    data.allQuestions.push(...d86News.map(q => ({ ...q, assetBase: q.assetBase || g5Base, grade: 5 })));
                    // Apply G5 Davos v8.9.87 targeted superseding overlay (preserving all .82 & .86 historical IDs)
                    const d87Res = await fetchExamPackage(appendAssetVersion(g5Base + 'v8.9.87/g5-questions-davos-v8987.json'));
                    if (!d87Res.ok) throw new Error('5. sınıf Davos v8.9.87 paketi yüklenemedi.');
                    const d87Pkg = await d87Res.json();
                    const d87News = Array.isArray(d87Pkg.questions) ? d87Pkg.questions : [];
                    const g5All87 = new Map(data.allQuestions.map(q => [q.id, q]));
                    const g5Sup87 = new Map();
                    for (const q of d87News) {
                        if (!q.id || !q.supersedes || !q.stem || !q.sample_answer || !Array.isArray(q.allowed_points) || !q.allowed_points.length ||
                            !q.allowed_points.every(pts => recordedCriteria(q, pts))) {
                            throw new Error('5. sınıf Davos v8.9.87 sorusu eksik alan/rubrik içeriyor: ' + (q?.id || 'unknown'));
                        }
                        if (g5All87.has(q.id)) throw new Error('5. sınıf Davos v8.9.87 soru kimliği çakışıyor: ' + q.id);
                        if (!g5All87.has(q.supersedes)) throw new Error('5. sınıf Davos v8.9.87 eski soru bulunamadı: ' + q.supersedes);
                        g5Sup87.set(q.supersedes, q.id);
                    }
                    const g5Inc87 = new Map();
                    for (const q of d87News) {
                        const oldQ = g5All87.get(q.supersedes);
                        const set = new Set(q.incompatible_with || []);
                        for (const x of (oldQ?.incompatible_with || [])) set.add(x);
                        for (const other of data.allQuestions) {
                            if ((other.incompatible_with || []).includes(q.supersedes)) set.add(other.id);
                        }
                        const mapped = new Set();
                        for (const x of set) {
                            const tgt = g5Sup87.get(x) || x;
                            if (tgt !== q.id && tgt !== q.supersedes && !replaced.has(tgt) && !g5Sup87.has(tgt)) mapped.add(tgt);
                        }
                        q.incompatible_with = Array.from(mapped);
                        for (const x of mapped) {
                            if (!g5Inc87.has(x)) g5Inc87.set(x, new Set());
                            g5Inc87.get(x).add(q.id);
                        }
                    }
                    for (const sid of g5Sup87.keys()) replaced.add(sid);
                    const g5RetEx = d87Pkg.retained_exclusions || {};
                    for (const [id, list] of Object.entries(g5RetEx)) {
                        const srcId = g5Sup87.get(id) || id;
                        for (const rawTgt of (list || [])) {
                            const tgtId = g5Sup87.get(rawTgt) || rawTgt;
                            if (srcId === tgtId) continue;
                            if (!g5Inc87.has(srcId)) g5Inc87.set(srcId, new Set());
                            g5Inc87.get(srcId).add(tgtId);
                            if (!g5Inc87.has(tgtId)) g5Inc87.set(tgtId, new Set());
                            g5Inc87.get(tgtId).add(srcId);
                        }
                    }
                    data.replacedQuestionIds = replaced;
                    data.allQuestions = data.allQuestions.map(q => {
                        const extra = g5Inc87.get(q.id);
                        if (!extra || !extra.size) return q;
                        return { ...q, incompatible_with: Array.from(new Set([...(q.incompatible_with || []), ...extra])) };
                    });
                    data.allQuestions.push(...d87News.map(q => ({ ...q, assetBase: q.assetBase || g5Base, grade: 5 })));
                    data.grade5DavosPoolVersion = d87Pkg.version;
                    // Merge all 10 Grade 5 outcomes (keeping study-only metadata)
                    const outById = new Map((data.allOutcomes || []).map(o => [o.id, o]));
                    for (const o of (sPkg.outcomes || [])) {
                        outById.set(o.id, { ...(outById.get(o.id) || {}), ...o });
                    }
                    data.allOutcomes = Array.from(outById.values());
                    // Wire official EBA 1Y (7/7/6/6) and 2Y (9/7/8/8/7) scenarios
                    data.scenarios = (sPkg.exam1_scenarios || []).map(sc => ({ ...sc, grade: 5, exam: 1 }));
                    data.secondExam = {
                        exam: 2,
                        grade: 5,
                        scenarios: (sPkg.exam2_scenarios || []).map(sc => ({ ...sc, grade: 5, exam: 2 }))
                    };
                    data.grade5V8980Loaded = true;
                    await loadGrade5StudyV8980(data);
                }

                if (isGrade6) {
                    const readDraft = async filename => {
                        const response = await fetchExamPackage(base + 'v8.9.64/' + filename);
                        if (!response.ok) throw new Error('6. sınıf yerel aday paketi yüklenemedi.');
                        return response.json();
                    };
                    const [u1, u1Study, u23, u23Study] = await Promise.all([
                        'u1-questions.json', 'u1-study.json', 'u23-questions.json', 'u23-study.json'
                    ].map(readDraft));
                    const questionPackage = {
                        version: u1.version,
                        questions: [...u1.questions, ...u23.questions]
                    };
                    const studyPackage = {
                        cards: [...u1Study.cards, ...u23Study.cards],
                        outcomes: [...u1Study.outcomes, ...u23Study.outcomes],
                        visualCredits: {...u1Study.visualCredits, ...u23Study.visualCredits}
                    };
                    const oldIds = new Set(data.allQuestions.map(question => question.id));
                    const newIds = new Set(questionPackage.questions.map(question => question.id));
                    const replacements = new Set(questionPackage.questions.map(question => question.supersedes));
                    if (questionPackage.version !== GRADE6_U1_POOL_VERSION || newIds.size !== 84 ||
                        questionPackage.questions.length !== 84 || replacements.size !== 84 ||
                        studyPackage.cards.length !== 48 || studyPackage.outcomes.length !== 8 ||
                        questionPackage.questions.some(question => oldIds.has(question.id) ||
                            !oldIds.has(question.supersedes) ||
                            !question.allowed_points?.length ||
                            !question.allowed_points.every(points => recordedCriteria(question, points)))) {
                        throw new Error('6. sınıf yerel aday soru, kart veya rubrik sayısı beklenenle uyuşmuyor.');
                    }
                    data.questionPoolVersion = GRADE6_U1_POOL_VERSION;
                    data.replacedQuestionIds = replacements;
                    data.allQuestions.push(...questionPackage.questions.map(q => ({...q, assetBase: base, grade: 6})));
                    const revisedCards = new Map(studyPackage.cards.map(card => [card.id, card]));
                    data.allCards = data.allCards.map(card => revisedCards.has(card.id)
                        ? {...card, ...revisedCards.get(card.id)} : card);
                    const documents = new Map(studyPackage.outcomes.map(doc => [doc.outcome_id, doc]));
                    data.allOutcomes = data.allOutcomes.map(outcome => {
                        const doc = documents.get(outcome.id);
                        return doc ? {...outcome, title: doc.title, short_title: doc.short_title} : outcome;
                    });
                    data.comprehensiveV3 = {
                        outcomes: studyPackage.outcomes.filter(doc => !doc.study_only),
                        study_only_outcomes: studyPackage.outcomes.filter(doc => doc.study_only)
                    };
                    data.visualCredits = Object.fromEntries(Object.values(studyPackage.visualCredits).map(credit => [
                        credit.asset, {...credit, asset: credit.asset.replace(/^assets\//, ''), credit: 'FenUp X · Onaylı öğrenci özeti, s. ' + credit.page}
                    ]));
                    await loadGrade6SecondExam(data, base);
                    await loadGrade6Rev92Questions(data, base);
                    await loadGrade6StudyRev93(data, base);
                }

                if (targetRev === '6.0.1') {
                    const patchResponse = await fetchExamPackage(base + 'content-patch-6.0.1.json');
                    if (!patchResponse.ok) throw new Error('İçerik düzeltmesi yüklenemedi.');
                    const patch = await patchResponse.json();
                    data.allQuestions = data.allQuestions.map(q => ({...q, ...(patch.questions.find(p => p.id === q.id) || {})}));
                    const revisedResponse = await fetchExamPackage(appendAssetVersion(base + 'v8.9.62/g7-1d1y-v8.json'));
                    if (!revisedResponse.ok) throw new Error('7. sınıf güncel soru havuzu yüklenemedi.');
                    const revised = await revisedResponse.json();
                    if (revised.version !== GRADE7_QUESTION_POOL_VERSION || revised.questions?.length !== 67) {
                        throw new Error('7. sınıf soru havuzu eksik veya uyumsuz.');
                    }
                    const knownIds = new Set(data.allQuestions.map(question => question.id));
                    const replacedIds = new Set();
                    for (const question of revised.questions) {
                        if (knownIds.has(question.id) || !knownIds.has(question.supersedes) ||
                            replacedIds.has(question.supersedes) || !question.allowed_points?.length ||
                            !question.allowed_points.every(points => recordedCriteria(question, points))) {
                            throw new Error('7. sınıf soru sürümü veya rubriği geçersiz.');
                        }
                        knownIds.add(question.id);
                        replacedIds.add(question.supersedes);
                    }
                    data.questionPoolVersion = revised.version;
                    data.replacedQuestionIds = replacedIds;
                    data.allQuestions.push(...revised.questions.map(question => ({
                        ...question, assetBase: base, grade: 7
                    })));
                    const secondFiles = await Promise.all(['g7-1d2y-questions.json', 'g7-1d2y-study.json'].map(async filename => {
                        const response = await fetchExamPackage(appendAssetVersion(base + 'v8.9.62/' + filename));
                        if (!response.ok) throw new Error('İkinci yazılı paketi eksik.');
                        return response.json();
                    })).catch(() => null);
                    if (secondFiles && validSecondExam(...secondFiles, knownIds)) {
                        const [exam, teaching] = secondFiles;
                        installSecondExam(data, exam, teaching, base, 7);
                        const localPreview = ['localhost', '127.0.0.1'].includes(location.hostname)
                            ? new URLSearchParams(location.search).get('visual-pilot') : null;
                        if (localPreview === '7s5') {
                            const response = await fetchExamPackage(base + 'v8.9.67/g7-s5-pilot.json');
                            if (!response.ok) throw new Error('Yerel S5 görsel pilotu yüklenemedi.');
                            const fixture = await response.json();
                            const questions = fixture.questions.map(q => ({ ...q, assetBase: base, grade: 7, exam: 2 }));
                            if (questions.length !== 7 || questions.reduce((sum, q) => sum + q.pilot_points, 0) !== 100 ||
                                questions.some(q => knownIds.has(q.id) || !recordedCriteria(q, q.pilot_points))) {
                                throw new Error('Yerel S5 prova verisi doğrulanamadı.');
                            }
                            data.s5VisualPilot = { ...fixture, questions };
                            data.allQuestions.push(...questions);
                        } else {
                            // Apply all three revisions together so a failed asset cannot mix question pools.
                            const complete = structuredClone(data);
                            try {
                                await loadGrade7VisualDraft(complete, teaching, base);
                                await loadGrade7VisualGroupB(complete, base);
                                await loadGrade7VisualGroupC(complete, base);
                                await loadGrade7StudyRev90(complete, base);
                                await loadGrade7MebiV1(complete, base);
                                await loadGrade7DavosV8976(complete, base);
                                data = complete;
                            } catch (error) {
                                if (state.attempt?.visualDraftVersion) throw error;
                                console.warn('Güncel 7. sınıf veri paketi eksik; kayıtlı temel paket kullanılıyor.', error);
                            }
                        }
                    } else if (state.attempt?.visualDraftVersion) {
                        throw new Error('Kayıtlı 7. sınıf çalışması için gereken yazılı paketi yüklenemedi.');
                    }
                }
                await loadOyssRevision(data, isGrade5 ? 5 : isGrade6 ? 6 : 7);
                await loadOyssAcademicRevision(data, isGrade5 ? 5 : isGrade6 ? 6 : 7);
                applyStudyContentR31(data);
                resolvedDataCache.set(targetRev, data);
                return data;
            })());
        }
        const incoming = await dataVersions.get(targetRev);
        resolvedDataCache.set(targetRev, incoming);
        if (apply) {
            if (!identityIs(owner) || request !== activeDataRequest || (showError && !isExamSceneActive())) return false;
            clearExamLoadError($('scene-yazili'));
            return applyLoadedData(targetRev, incoming);
        }
        return true;
    } catch (err) {
        console.error('Yazılı verisi yüklenemedi:', err);
        dataVersions.delete(targetRev);
        resolvedDataCache.delete(targetRev);
        const container = $('scene-yazili');
        if (container && identityIs(owner) && showError && request === activeDataRequest && isExamSceneActive()) {
            showExamLoadError(container);
        }
        return false;
    }
}

let lastOpenExamOptions = {};
let examLoadRetryInFlight = false;
let examOpenToken = 0;
let examRetryToken = 0;

function isExamSceneActive() {
    const scene = $('scene-yazili');
    return !!(scene && !scene.classList.contains('is-hidden') && !scene.hasAttribute('inert') && scene.getAttribute('aria-hidden') !== 'true');
}

function clearExamLoadError(container) {
    if (!container) return;
    container.querySelector('#exam-load-error-panel')?.remove();
    container.querySelectorAll('[data-exam-err-hidden]').forEach(el => {
        const prevVal = el.getAttribute('data-exam-err-prev-display');
        const prevPri = el.getAttribute('data-exam-err-prev-priority') || '';
        el.removeAttribute('data-exam-err-hidden');
        el.removeAttribute('data-exam-err-prev-display');
        el.removeAttribute('data-exam-err-prev-priority');
        if (prevVal) {
            el.style.setProperty('display', prevVal, prevPri);
        } else {
            el.style.removeProperty('display');
        }
    });
}

function showExamLoadError(container) {
    if (!container || !isExamSceneActive()) return;
    for (const child of [...container.children]) {
        if (child.id === 'exam-load-error-panel') continue;
        if (!child.hasAttribute('data-exam-err-hidden')) {
            child.setAttribute('data-exam-err-hidden', '1');
            child.setAttribute('data-exam-err-prev-display', child.style.getPropertyValue('display'));
            child.setAttribute('data-exam-err-prev-priority', child.style.getPropertyPriority('display'));
            child.style.setProperty('display', 'none', 'important');
        }
    }
    let panel = container.querySelector('#exam-load-error-panel');
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'exam-load-error-panel';
        panel.setAttribute('role', 'alert');
        panel.setAttribute('aria-live', 'assertive');
        panel.tabIndex = -1;
        panel.innerHTML = `
            <div class="exam-header-bar">
                <button type="button" class="back-link btn-back-home" id="btn-exam-err-home"><i class="fas fa-arrow-left"></i> Ana Sayfaya Dön</button>
                <span class="exam-badge">Yükleme Hatası</span>
            </div>
            <div class="exam-panel">
                <h3 style="color:#f87171;"><i class="fas fa-exclamation-triangle"></i> İçerik Yüklenemedi</h3>
                <p style="color:#cbd5e1;">Yazılıya Hazırlık verileri alınırken bir ağ veya dosya okuma sorunu oluştu.</p>
                <button type="button" class="exam-btn-primary" id="btn-exam-err-retry"><i class="fas fa-redo"></i> Tekrar Dene</button>
            </div>
        `;
        container.prepend(panel);
    }
    const btnHome = panel.querySelector('#btn-exam-err-home');
    if (btnHome && window.scenes?.home) {
        btnHome.onclick = () => {
            examOpenToken++;
            examRetryToken++;
            examLoadRetryInFlight = false;
            clearExamLoadError(container);
            window.switchScene(container, window.scenes.home);
        };
    }
    const btnRetry = panel.querySelector('#btn-exam-err-retry');
    if (btnRetry) {
        btnRetry.disabled = false;
        btnRetry.onclick = async () => {
            if (examLoadRetryInFlight) return;
            const retryToken = ++examRetryToken;
            examLoadRetryInFlight = true;
            btnRetry.disabled = true;
            try {
                await openExamView(lastOpenExamOptions);
            } finally {
                if (retryToken === examRetryToken) {
                    examLoadRetryInFlight = false;
                    if (btnRetry.isConnected) btnRetry.disabled = false;
                }
            }
        };
        btnRetry.focus({ preventScroll: true });
    } else {
        panel.focus({ preventScroll: true });
    }
}

// --- AKIŞ MOTORU (State Machine): Senaryo Seçimi → Tercih → Konu/Prova → Değerlendirme → Özet ---
export function goToStep(step, options = {}) {
    const previousStep = state.currentStep;
    if (previousStep === 'study' && step !== 'study') persistStudyPosition(true);
    if (step !== 'study') {
        clearStudyOnlyContext();
        if (previousStep === 'study' && step !== 'scope') state.focusedStudy = null;
        quickObserver?.disconnect();
        quickFallback = false;
        if (state.evalReturn) {
            state.evalReturn = false;
            state.returnToSummary = false;
            state.studyMode = 'free';
        }
    }
    stopAnimation();
    closePrintPreview();
    if (step !== 'practice') {
        stopExamCountdown(true);
    }
    const picker = $('practice-q-picker-dropdown');
    if (picker) picker.classList.add('is-hidden');
    const pickerButton = $('btn-practice-q-picker');
    if (pickerButton) { pickerButton.setAttribute('aria-expanded', 'false'); pickerButton.classList.remove('active'); }
    if (step !== 'study') {
        exitStudyFullscreen();
    }
    syncSharedHistoryOnly();
    if (!state.attempt && ['eval','summary'].includes(step)) step = 'choice';
    if (!state.attempt && step === 'practice' && !setupPracticeNewMode && state.migrationNotice) step = 'choice';
    state.currentStep = step;
    saveState();

    const views = {
        scope: $('exam-view-scope'),
        choice: $('exam-view-choice'),
        study: $('exam-view-study'),
        practice: $('exam-view-practice'),
        eval: $('exam-view-eval'),
        summary: $('exam-view-summary')
    };

    Object.keys(views).forEach(key => {
        const v = views[key];
        if (v) {
            const isActive = (key === step);
            const wasHidden = v.classList.contains('is-hidden');
            v.classList.toggle('is-hidden', !isActive);
            v.setAttribute('aria-hidden', String(!isActive));
            if (isActive) {
                v.style.display = (key === 'study') ? 'flex' : 'block';
                v.removeAttribute('inert');
                if (wasHidden && v.firstElementChild) {
                    v.firstElementChild.style.visibility = 'visible';
                    void v.offsetHeight;
                    v.firstElementChild.style.removeProperty('visibility');
                }
            } else {
                v.style.display = 'none';
                v.setAttribute('inert', '');
            }
        }
    });

    const scopeBadge = $('exam-scope-badge');
    if (scopeBadge) {
        scopeBadge.style.display = (step === 'scope') ? 'none' : 'inline-block';
    }

    if (step === 'scope') renderScope();
    else if (step === 'choice') renderChoice();
    else if (step === 'study') renderStudy(state.studyCardIdx || 0);
    else if (step === 'practice') renderPractice();
    else if (step === 'eval') renderEval();
    else if (step === 'summary') renderSummary();

    const sceneYazili = $('scene-yazili');
    if (sceneYazili) {
        sceneYazili.classList.toggle('study-active', step === 'study');
        sceneYazili.classList.toggle('practice-active', step === 'practice');
        sceneYazili.classList.toggle('eval-active', step === 'eval');
        sceneYazili.classList.toggle('summary-active', step === 'summary');
        sceneYazili.classList.toggle('choice-active', step === 'choice');
        sceneYazili.classList.toggle('scope-active', step === 'scope');
        sceneYazili.scrollTop = 0;
    }
    if (typeof window !== 'undefined') {
        window.scrollTo(0, 0);
    }

    if (step === 'study') restoreSavedStudyPosition();
    updateBackControls();
    if (!options.restore) window.FenUpNavigation?.record(options.replace || (step === 'eval' && previousStep === 'practice'));

    // Her ekran değişiminde odak noktasını ilgili ekranın başlığına taşı
    const activeViewEl = views[step];
    if (activeViewEl) {
        const heading = activeViewEl.querySelector('h2, h3, .exam-section-heading, .exam-card-title, .exam-card-eyebrow');
        if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus({ preventScroll: true });
        }
    }
}

function saveProgress() {
    persistStudyPosition(true);
    syncSharedHistoryOnly();
    const a = state.attempt;
    const answer = $('practice-text-ans');
    if (a && state.currentStep === 'practice' && !setupPracticeNewMode && !a.finished && a.status === 'in_progress' && answer) {
        const id = a.ids[a.activeQuestionIndex || 0];
        if (id) {
            if (answer.value !== answer.defaultValue) a.answers[id] = answer.value;
            a.updatedAt = Date.now();
        }
    }
    saveState();
}
function getRoute() {
    return {
        step: state.currentStep === 'practice' && (!state.attempt || setupPracticeNewMode) ? 'setup' : state.currentStep,
        ...((getActiveGrade() === '7' || DATA?.questionPoolVersion === GRADE6_U1_POOL_VERSION)
            ? { examNumber: getActiveExamNumber(), scenarioNumber: getActiveScenarioNumber() } : {}),
        ...(state.currentStep === 'study' && state.studyOnlyContext ? { studyOnly: state.studyOnlyContext } : {}),
        mode: state.currentStep === 'study' && state.studyOnlyContext ? 'study-only' :
            state.currentStep === 'study' && state.returnToSummary ? (state.evalReturn ? 'solution' : 'review') : 'free',
        ...((state.currentStep === 'eval' || state.evalReturn) ? { question: state.attempt?.ids[state.attempt.evalQuestionIndex] } : {}),
        ...(state.currentStep === 'study' && state.focusedStudy ? {
            studyOutcome: state.focusedStudy.outcome,
            studyDepth: state.focusedStudy.depth
        } : {}),
        ...(state.attempt ? { attempt: state.attempt.routeKey } : {})
    };
}
function backStep(step) {
    saveProgress();
    if (step === 'scope') {
        state.hasSelectedScope = false;
        goToStep('scope', { replace: true });
        return;
    }
    if (!window.FenUpNavigation?.backTo({ scene: 'scene-yazili', step })) goToStep(step);
}
function updateBackControls() {
    const step = state.currentStep;
    const review = step === 'study' && state.returnToSummary;
    const button = $('btn-exam-step-back');
    if (button) {
        let label = 'Geri';
        if (step === 'scope') label = 'Ana Sayfa';
        else if (step === 'choice') label = 'Senaryo Seçimi';
        else if (review) label = state.evalReturn ? 'Prova' : 'Çalışma Özeti';
        else if (['study', 'practice', 'eval'].includes(step)) label = 'Çalışma Seçimi';
        button.textContent = `← ${label}`;
        button.removeAttribute('aria-label');
        button.title = `${label} sayfasına dön`;
        if (step === 'scope') {
            button.classList.add('scope-back-home', 'btn-back-home', 'btn-lab-nav-home');
        } else {
            button.classList.remove('scope-back-home', 'btn-back-home', 'btn-lab-nav-home');
        }
        button.onclick = () => {
            if (step === 'scope') window.returnToHome?.();
            else backStep(review ? (state.evalReturn ? 'eval' : 'summary') : step === 'choice' ? 'scope' : 'choice');
        };
    }
    // Keep scope combobox accessible names reliably populated across scene transitions
    const a11ySelects = [
        ['exam-select-grade', 'Sınıf seçimi'],
        ['exam-select-period', 'Yazılı dönemi seçimi'],
        ['exam-select-scenario', 'MEB senaryosu seçimi']
    ];
    for (const [id, aria] of a11ySelects) {
        const el = $(id);
        if (el && !el.getAttribute('aria-label')) el.setAttribute('aria-label', aria);
    }
}
function restoreExamRoute(route) {
    let step = route?.step || 'scope';
    if (!['scope', 'choice', 'study', 'setup', 'practice', 'eval', 'summary'].includes(step)) step = 'scope';
    const a = state.attempt;
    if (route?.attempt && route.attempt !== a?.routeKey) step = 'choice';
    if ((getActiveGrade() === '7' || DATA?.questionPoolVersion === GRADE6_U1_POOL_VERSION) && route?.examNumber) {
        state.selectedExam = route.examNumber === 2 && DATA?.secondExam ? '2' : '1';
        if (route.scenarioNumber) state.selectedScenario = String(route.scenarioNumber);
        syncScenarioData();
    }
    if (['practice', 'eval', 'summary'].includes(step) && a) resumeAttemptScope(a);
    const attemptRev = a?.contentRevision || '1';
    if (['practice', 'eval', 'summary'].includes(step) && loadedRevision !== attemptRev && resolvedDataCache.has(attemptRev)) {
        applyLoadedData(attemptRev, resolvedDataCache.get(attemptRev));
    }
    const usableAttempt = a && Array.isArray(a.ids) && a.ids.length >= 6 && a.ids.length <= 9 && a.ids.every(id => (DATA?.allQuestions || QUESTIONS).some(q => q.id === id));
    if (['practice', 'eval', 'summary'].includes(step) && !usableAttempt) step = 'choice';
    if (step !== 'scope') state.hasSelectedScope = true;
    if (a && step === 'practice' && (a.finished || a.status !== 'in_progress')) step = a.finished ? 'summary' : 'eval';
    if (step === 'eval') {
        state.reviewingEval = !!a?.finished;
        const index = a?.ids.indexOf(route?.question);
        if (index >= 0) a.evalQuestionIndex = index;
    }
    if (step === 'summary' && !a?.finished) step = 'choice';
    setupPracticeNewMode = step === 'setup';
    if (step === 'study' && route?.studyOnly) {
        if (restoreStudyOnlyContext(route.studyOnly)) goToStep('study', { restore: true });
        else goToStep('choice', { restore: true });
        return;
    }
    if (step === 'study') clearStudyOnlyContext();
    if (step === 'study' && route?.studyOutcome) {
        const context = focusedStudyContext({
            attempt: route.attempt,
            source: route.mode === 'solution' ? 'eval' : 'summary',
            question: route.question,
            outcome: route.studyOutcome,
            depth: route.studyDepth
        });
        if (context) {
            applyFocusedStudy(context);
            goToStep('study', { restore: true });
        } else {
            state.focusedStudy = null;
            goToStep(usableAttempt ? (a.finished ? 'summary' : 'eval') : 'choice', { restore: true });
        }
        return;
    }
    if (step === 'study') {
        state.focusedStudy = null;
        state.evalReturn = route?.mode === 'solution' && usableAttempt &&
            route.question === a.ids[a.evalQuestionIndex] && a.contentRevision === loadedRevision &&
            Number(a.scenarioNumber) === getActiveScenarioNumber();
        if (route?.mode === 'solution') {
            const outcome = (DATA?.allQuestions || QUESTIONS).find(q => q.id === route.question)?.outcome_id;
            const idx = resolveQuickTarget(null, outcome, a?.scenarioNumber);
            if (!state.evalReturn || idx < 0 || !quickPilot()) {
                alert('Bu çözüm geçerli provayla eşleşmedi. Çalışma seçiminden devam edebilirsin.');
                step = 'choice';
            } else {
                state.quickOutcome = outcome;
                state.studyCardIdx = idx;
                state.reviewCardIds = [CARDS[idx].id];
            }
        }
        state.returnToSummary = state.evalReturn || (route?.mode === 'review' && !!a?.finished);
        state.studyMode = state.returnToSummary ? 'review' : 'free';
        const studyRev = state.returnToSummary ? attemptRev : (state.activeStudyRevision || state.savedStudy?.contentRevision || getActiveContentRevision());
        if (loadedRevision !== studyRev && resolvedDataCache.has(studyRev)) {
            applyLoadedData(studyRev, resolvedDataCache.get(studyRev));
        }
    } else if (['scope', 'choice', 'setup'].includes(step)) {
        const activeRev = getActiveContentRevision();
        if (loadedRevision !== activeRev && resolvedDataCache.has(activeRev)) {
            applyLoadedData(activeRev, resolvedDataCache.get(activeRev));
        }
    }
    goToStep(step === 'setup' ? 'practice' : step, { restore: true });
}

function updateScopeAccordion() {
    const summaryEl = $('exam-scope-content-summary');
    if (!summaryEl) return;
    const scenario = getActiveScenario();
    const outcomeNames = {
        'FB.5.1.1': 'Güneş’in Yapısı ve Dönme Hareketi',
        'FB.5.1.2': 'Ay’ın Özellikleri ve Hareketleri',
        'FB.5.1.3': 'Ay’ın Evreleri',
        'FB.5.1.4': 'Güneş, Dünya ve Ay’ın Büyüklükleri ve Hareketleri',
        'FB.5.2.1': 'Kuvvet ve Dinamometre ile Ölçümü',
        'FB.5.2.2': 'Basit Dinamometre Tasarımı',
        'FB.5.2.3': 'Kütle ve Ağırlık',
        'FB.5.2.4': 'Sürtünme Kuvveti',
        'FB.5.3.1': 'Hücre, Organeller ve Mikroskop',
        'FB.5.3.2': 'Hücreden Organizmaya',
        'FB.6.1.1': 'Güneş Sistemindeki Gezegenler',
        'FB.6.1.2': 'Güneş Sistemi Modeli',
        'FB.6.1.3': 'Güneş ve Ay Tutulmaları',
        'FB.6.1.4': 'Güneş ve Ay Tutulması Modelleri',
        'FB.6.2.1': 'Bileşke Kuvvet',
        'FB.6.2.2': 'Dengelenmiş ve Dengelenmemiş Kuvvetler',
        'FB.6.2.3': 'Sürat ve Hız',
        'FB.6.3.1': 'Eşeyli ve Eşeysiz Üreme',
        'FB.7.1.1': 'Uzay Araştırmaları',
        'FB.7.1.2': 'Uzay Gözlem Araçları Modelleri',
        'FB.7.1.3': 'Uzay Kirliliği',
        'FB.7.1.4': 'Yıldızların Yaşamı',
        'FB.7.1.5': 'Yıldızlar, Galaksiler ve Evren',
        'FB.7.2.1': 'Fiziksel Anlamda İş',
        'FB.7.2.2': 'Kinetik ve Potansiyel Enerji'
    };

    const itemsHtml = scenario.allocation.map(alloc => {
        const name = outcomeNames[alloc.outcome_id] || DATA?.allOutcomes?.find(o => o.id === alloc.outcome_id)?.short_title || alloc.outcome_id;
        return `<li><strong>${esc(name)}:</strong> ${alloc.count} soru</li>`;
    }).join('');

    const codesHtml = scenario.allocation.map(alloc => `${alloc.outcome_id} (${alloc.count} soru)`).join(', ');

    summaryEl.innerHTML = `
        <ul class="exam-outcome-distribution-list">
            ${itemsHtml}
        </ul>
        <p class="exam-body-note">Toplam ${scenario.question_count} açık uçlu soru içerir.</p>
        <details class="exam-sub-details" style="margin-top: 8px;">
            <summary style="font-size: 0.82rem; color: #94a3b8; cursor: pointer;">Öğrenme çıktılarını gör</summary>
            <div style="font-size: 0.8rem; color: #94a3b8; padding: 6px 0;">
                ${codesHtml}
            </div>
        </details>
    `;

    const scopeBadge = $('exam-scope-badge');
    if (scopeBadge) {
        scopeBadge.textContent = `${getActiveGrade()}. Sınıf · ${examScopeLabel()} · Senaryo ${scenario.scenario}`;
    }
}

function syncScopeSelectOptions(selectScenario, grade) {
    if (!selectScenario) return;
    const maxSc = selectableOyssScenarios().length || (getActiveExamNumber() === 2 ? 5 : grade === '6' ? 6 : 4);
    let curVal = parseInt(state.selectedScenario, 10) || 2;
    if (curVal < 1 || curVal > maxSc) {
        curVal = grade === '5' ? 1 : 2;
        state.selectedScenario = String(curVal);
    }
    const existingOpts = selectScenario.querySelectorAll('option');
    if (existingOpts.length !== maxSc) {
        let html = '';
        for (let i = 1; i <= maxSc; i++) {
            html += `<option value="${i}"${i === curVal ? ' selected' : ''}>Senaryo ${i}</option>`;
        }
        selectScenario.innerHTML = html;
    }
    selectScenario.value = String(curVal);
}

function bindScopeContinue() {
    const btnContinue = $('btn-scope-continue');
    if (!btnContinue) return;
    btnContinue.onclick = async (e) => {
        if (e) e.preventDefault();
        try {
            const selectGrade = $('exam-select-grade');
            if (selectGrade && (selectGrade.value === '5' || selectGrade.value === '6' || selectGrade.value === '7')) {
                state.selectedGrade = selectGrade.value;
            }
            const period = $('exam-select-period');
            state.selectedExam = hasSecondExam() && period?.value === '1-2' ? '2' : '1';
            const selectScenario = $('exam-select-scenario');
            if (selectScenario) {
                state.selectedScenario = selectScenario.value;
            }
            const activeRev = getActiveContentRevision();
            const scenario = state.selectedScenario;
            const exam = state.selectedExam;
            if (!DATA || loadedRevision !== activeRev) {
                const origHtml = btnContinue.innerHTML;
                btnContinue.disabled = true;
                btnContinue.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Hazırlanıyor...';
                const ok = await loadData(activeRev);
                btnContinue.disabled = false;
                btnContinue.innerHTML = origHtml;
                if (state.currentStep !== 'scope' || activeRev !== getActiveContentRevision() ||
                    scenario !== state.selectedScenario || exam !== state.selectedExam) return;
                if (!ok) {
                    alert('Yazılı verileri yüklenirken bir sorun oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin.');
                    return;
                }
            }
            syncScenarioData();
            state.hasSelectedScope = true;
            saveState();

            // GA4: senaryo_secildi etkinliği
            const activeSc = getActiveScenario();
            const scId = activeSc ? `senaryo-${activeSc.scenario}` : `senaryo-${state.selectedScenario || '1'}`;
            const totalQ = activeSc ? (activeSc.question_count || 0) : 0;
            trackFenUpEvent('senaryo_secildi', {
                grade: getActiveGrade(),
                senaryo: scId,
                total_questions: totalQ
            });

            goToStep('choice');
        } catch (err) {
            console.error('Hazırlanmaya başlarken hata:', err);
            state.hasSelectedScope = true;
            saveState();
            goToStep('choice');
        }
    };
}

// 1. AŞAMA: SENARYO VE KAPSAM SEÇİMİ
function syncScopeExamOptions() {
    const period = $('exam-select-period');
    if (!period) return;
    const grade = getActiveGrade();
    const second = hasSecondExam() || grade === '5' || grade === '6' || grade === '7';
    if (!second) state.selectedExam = '1';
    const option = period.querySelector('[value="1-2"]');
    if (second && !option) period.add(new Option('1. Dönem 2. Yazılı', '1-2'));
    else if (!second) option?.remove();
    period.value = `1-${getActiveExamNumber()}`;
    syncScopeSelectOptions($('exam-select-scenario'), grade);
}

// A visible but not yet initialized scope must never accept a selection.
function setScopeControlsReady(ready) {
    for (const id of ['exam-select-grade', 'exam-select-period', 'exam-select-scenario', 'btn-scope-continue']) {
        const control = $(id);
        if (control) control.disabled = !ready;
    }
    const scope = $('exam-view-scope');
    if (scope) scope.setAttribute('aria-busy', ready ? 'false' : 'true');
}

function renderScope() {
    setScopeControlsReady(false);
    const activeRev = getActiveContentRevision();
    if (loadedRevision !== activeRev) {
        if (resolvedDataCache.has(activeRev)) {
            applyLoadedData(activeRev, resolvedDataCache.get(activeRev));
        } else {
            loadData(activeRev, true, true).then(ok => {
                if (ok && state.currentStep === 'scope' && activeRev === getActiveContentRevision()) {
                    syncScopeExamOptions();
                    syncScenarioData();
                    updateScopeAccordion();
                    setScopeControlsReady(true);
                }
            });
        }
    }
    syncScenarioData();
    bindScopeContinue();

    const selectGrade = $('exam-select-grade');
    const selectScenario = $('exam-select-scenario');
    if (selectGrade) {
        selectGrade.value = getActiveGrade();
        selectGrade.onchange = async () => {
            setScopeControlsReady(false);
            state.selectedGrade = (selectGrade.value === '5' || selectGrade.value === '6') ? selectGrade.value : '7';
            state.selectedExam = '1';
            syncScopeExamOptions();
            saveState();
            const rev = getActiveContentRevision();
            if (!await loadData(rev, true) || rev !== getActiveContentRevision() ||
                state.currentStep !== 'scope') return;
            syncScopeExamOptions();
            syncScenarioData();
            updateScopeAccordion();
            setScopeControlsReady(true);
        };
    }

    const period = $('exam-select-period');
    syncScopeExamOptions();
    if (period) period.onchange = () => {
        state.selectedExam = period.value === '1-2' ? '2' : '1';
        state.selectedScenario = '1';
        syncScopeExamOptions();
        syncScenarioData();
        updateScopeAccordion();
        saveState();
    };
    if (selectScenario) {
        selectScenario.onchange = () => {
            state.selectedScenario = selectScenario.value;
            saveState();
            syncScenarioData();
            updateScopeAccordion();
        };
    }

    updateScopeAccordion();
    if (loadedRevision === activeRev) setScopeControlsReady(true);
}

// 2. AŞAMA: HAZIRLIK TERCİHİ
function renderChoice() {
    syncSharedHistoryOnly();
    const activeRev = getActiveContentRevision();
    if (loadedRevision !== activeRev) {
        if (resolvedDataCache.has(activeRev)) {
            applyLoadedData(activeRev, resolvedDataCache.get(activeRev));
        } else {
            loadData(activeRev, false).then(ok => {
                if (ok && state.currentStep === 'choice') renderChoice();
            });
            return;
        }
    }

    const btnBack = $('btn-choice-change-scope');
    if (btnBack) {
        btnBack.onclick = () => {
            state.hasSelectedScope = false;
            saveState();
            backStep('scope');
        };
    }

    // Idempotent V6 Geçiş Bildirimi
    const noticeEl = $('exam-choice-migration-notice');
    if (noticeEl) {
        if (state.migrationNotice) {
            noticeEl.textContent = state.migrationNotice;
            noticeEl.style.display = 'block';
            state.migrationNotice = null;
            saveState();
        } else {
            noticeEl.style.display = 'none';
        }
    }

    const btnStudy = $('btn-choice-go-study');
    if (btnStudy) {
        btnStudy.onclick = async () => {
            refreshStudyTombstone(); state.studySuppressedByRemoteDelete=false;
            state.focusedStudy = null;
            const targetRev = getActiveContentRevision();
            if (loadedRevision !== targetRev) {
                const ok = await loadData(targetRev);
                if (!ok) return;
            }
            state.studyMode = 'free';
            state.returnToSummary = false;
            state.activeStudyRevision = targetRev;
            state.studySessionIsFresh = true;
            state.studyModeChosen = false;
            state.quickOutcome = '';
            state.studyCardIdx = 0;
            goToStep('study');
        };
    }

    const btnPractice = $('btn-choice-go-practice');
    if (btnPractice) {
        btnPractice.onclick = async () => {
            const targetRev = getActiveContentRevision();
            if (loadedRevision !== targetRev) {
                const ok = await loadData(targetRev);
                if (!ok) return;
            }
            currentPrintMode = 'blank';
            setupPracticeNewMode = true;
            goToStep('practice');
        };
    }

    // Dinamik konu ve soru sayaçları ve senaryo rozeti
    const scenario = getActiveScenario();
    const scNum = scenario.scenario;
    const activeGrade = getActiveGrade();
    const choiceScopePill = document.querySelector('.exam-choice-scope-pill');
    if (choiceScopePill) {
        choiceScopePill.innerHTML = `<i class="fas fa-check-circle"></i> ${activeGrade}. Sınıf · ${examScopeLabel()} · Senaryo ${scNum}`;
    }

    const studyCountEl = $('choice-study-count');
    if (studyCountEl) {
        const scenarioTopics = Array.isArray(scenario?.allocation)
            ? scenario.allocation.filter(a => Number(a?.count || 0) > 0).length
            : 0;
        const topicCount = (activeGrade === '5' && !DATA?.grade5V8980Loaded)
            ? ((DATA?.allOutcomes || DATA?.outcomes || []).length || 5)
            : (scenarioTopics || (DATA?.allOutcomes || DATA?.outcomes || []).length || 6);
        if (quickPilot()) studyCountEl.textContent = `${topicCount} öğrenme çıktısı`;
        else studyCountEl.innerHTML = `<i class="fas fa-clone"></i> ${topicCount} konu · ${CARDS.length} bilgi kartı`;
    }

    const practiceCountEl = $('choice-practice-count');
    if (practiceCountEl) {
        practiceCountEl.innerHTML = `<i class="fas fa-pen-alt"></i> ${scenario.question_count} soruluk prova`;
    }

    const archiveView = $('exam-historical-s5-archive');
    if (archiveView) {
        const archived = activeGrade === '7' ? state.historicalGrade7Scenario5 : null;
        archiveView.hidden = !archived;
        archiveView.innerHTML = archived ? `
            <summary>Senaryo 5 · Arşiv kaydı</summary>
            ${Number.isFinite(archived.score) ? `<p>Kayıtlı puan: ${esc(archived.score)} / ${esc(archived.totalPoints || 100)}</p>` : ''}
            ${getAttemptQuestions(archived).map((question, index) => `
                <details>
                    <summary>${index + 1}. ${esc(question.title)} · ${esc(archived.questionPoints?.[question.id] ?? '—')} puan</summary>
                    <p class="exam-body-p">${esc(question.stem)}</p>
                    ${questionVisualHtml(question, { showCredit: true })}
                    <p class="exam-body-p"><strong>Kayıtlı cevap</strong> ${esc(archived.answers?.[question.id] || '—')}</p>
                    <p class="exam-body-p"><strong>Örnek cevap</strong> ${esc(getQuestionSampleAnswer(question))}</p>
                    ${archived.criteriaMap?.[question.id]?.length ? `<ul>${archived.criteriaMap[question.id].map(c =>
                        `<li>${esc(c.text)} · ${esc(c.points)} p</li>`).join('')}</ul>` : ''}
                </details>
            `).join('')}
        ` : '';
    }

    // Kaldığın Çalışmalar Bölümü (Tek Kompakt Kart & Kaydı Kaldır)
    const savedSection = $('choice-saved-works-section');
    const singleWorkCard = $('choice-saved-work-card');
    const savedStudyCard = $('choice-saved-study-card');
    const savedCard = $('choice-saved-attempt-card');

    const s = state.savedStudy;
    const hasUnfinishedStudy = !!(s && typeof s.cardIdx === 'number' && s.cardIdx >= 0 && (s.cardIdx > 0 || (Array.isArray(s.visitedCards) && s.visitedCards.length > 0)));

    const a = state.attempt;
    const isAttemptFinished = !!(a && (a.status === 'completed' || a.finished));
    const hasUnfinishedAttempt = !!(a && Array.isArray(a.ids) && a.ids.length >= 6 && a.ids.length <= 9 && !isAttemptFinished);

    const anySaved = hasUnfinishedStudy || hasUnfinishedAttempt;
    const btnResumeFocus = $('btn-resume-focused-study');
    if (btnResumeFocus) {
        const pending = focusedStudyContext(state.focusedStudy);
        btnResumeFocus.hidden = !pending;
        btnResumeFocus.onclick = pending ? () => openFocusedStudy(pending) : null;
    }

    if (savedSection) {
        savedSection.classList.toggle('is-hidden', !anySaved);
        savedSection.style.display = anySaved ? 'block' : 'none';
    }

    // Tek kart için en son oturumu belirle
    let activeSessionType = null;
    if (hasUnfinishedStudy && hasUnfinishedAttempt) {
        const studyTime = Number(s.updatedAt || s.timestamp || 0);
        const attemptTime = Number(a.updatedAt || a.startedAt || a.timestamp || 0);
        activeSessionType = (studyTime > attemptTime) ? 'study' : 'attempt';
    } else if (hasUnfinishedAttempt) {
        activeSessionType = 'attempt';
    } else if (hasUnfinishedStudy) {
        activeSessionType = 'study';
    }

    // Tek Kompakt Kart Render
    if (singleWorkCard) {
        if (anySaved && activeSessionType) {
            singleWorkCard.classList.remove('is-hidden');
            singleWorkCard.style.display = 'flex';

            const iconEl = $('saved-work-icon');
            const eyebrowEl = $('saved-work-eyebrow');
            const titleEl = $('saved-work-title');
            const descEl = $('saved-work-desc');
            const versionNoteEl = $('saved-work-version-note');
            const badgeEl = $('saved-work-badge');
            const metaTagEl = $('saved-work-meta-tag');
            const btnResume = $('btn-resume-saved-work');
            const btnResumeLabel = $('btn-resume-saved-work-label');
            const btnClear = $('btn-clear-saved-work');

            if (btnClear) {
                btnClear.onclick = () => {
                    const ok = (typeof window !== 'undefined' && typeof window.confirm === 'function')
                        ? window.confirm('Kaldığın çalışma kaydı silinsin mi?')
                        : true;
                    if (ok) {
                        clearSavedProgress(activeSessionType || 'all');
                        renderChoice();
                    }
                };
            }

            if (activeSessionType === 'study') {
                const sRev = s.contentRevision || CONTENT_REVISION;
                const sData = resolvedDataCache.get(sRev) || (loadedRevision === sRev ? DATA : null);
                const totalCards = s.totalCards || sData?.cards?.length || (sRev === '3.0.0' ? 24 : 34);
                const clampedIdx = Math.min(Math.max(0, s.cardIdx), totalCards - 1);
                const cardObj = sRev === CONTENT_REVISION
                    ? sData?.allCards?.find(c => c.id === s.cardId)
                    : sData?.cards?.[clampedIdx];
                const cardTitle = s.cardTitle || cardObj?.title || '';
                const outcomeId = s.outcomeId || cardObj?.outcome_id || `Senaryo ${scNum}`;

                const sGrade = revisionToGrade(sRev, '7');
                if (iconEl) iconEl.innerHTML = '<i class="fas fa-book-open"></i>';
                if (eyebrowEl) eyebrowEl.textContent = `${sGrade}. Sınıf · ${examScopeLabel(s.examNumber || 1)} · Senaryo ${s.scenarioNumber || scNum} · Konu Çalışması`;
                if (titleEl) titleEl.textContent = 'Devam Eden Konu Çalışması';
                const isModernStudyRev = [CONTENT_REVISION, GRADE5_CONTENT_REVISION, GRADE6_CONTENT_REVISION].includes(sRev);
                if (descEl) {
                    if (isModernStudyRev) descEl.textContent = cardTitle || 'Konu çalışmana devam et';
                    else descEl.textContent = cardTitle
                        ? `Kaldığın öğrenme çıktısı: "${cardTitle}"`
                        : 'Önceki konu çalışmana kaldığın yerden devam edebilirsin.';
                }
                if (versionNoteEl) {
                    if (!isModernStudyRev) {
                        versionNoteEl.classList.remove('is-hidden');
                        versionNoteEl.style.display = 'block';
                        versionNoteEl.textContent = `Bu kayıt önceki içerik sürümüyle (${sRev}) kaldığın yerden sürdürülür. Yeni konu çalışması güncel içerikle başlar.`;
                    } else {
                        versionNoteEl.classList.add('is-hidden');
                        versionNoteEl.style.display = 'none';
                        versionNoteEl.textContent = '';
                    }
                }
                if (badgeEl && isModernStudyRev) badgeEl.textContent = outcomeId;
                else if (badgeEl) badgeEl.innerHTML = `<i class="fas fa-book-open"></i> Konu ${clampedIdx + 1} / ${totalCards}`;
                if (metaTagEl) metaTagEl.innerHTML = `<i class="fas fa-tag"></i> ${esc(outcomeId)}`;
                if (btnResumeLabel) btnResumeLabel.textContent = 'Devam Et';

                if (btnResume) {
                    btnResume.onclick = async () => {
                        const targetRev = state.savedStudy?.contentRevision || CONTENT_REVISION;
                        if (loadedRevision !== targetRev) {
                            const ok = await loadData(targetRev);
                            if (!ok) return;
                        }
                        state.studyMode = 'free';
                        state.returnToSummary = false;
                        state.activeStudyRevision = targetRev;
                        state.studySessionIsFresh = false;
                        state.studyCardIdx = resumeStudyPosition();
                        goToStep('study');
                    };
                }
            } else {
                // activeSessionType === 'attempt'
                const aRev = a.contentRevision || '1';
                const answeredCount = a.ids.filter(qid => hasPracticeAnswer(qid, a)).length;
                const evalCount = a.ids.filter(qid => !!(a.evaluatedQuestions?.[qid] || a.evaluations?.[qid])).length;
                const profileText = isModernOyssAttempt(a) ? 'OYSS Tarzı' : (names[a.profile] || (a.profile === 'zorlayici' ? 'Zorlayıcı' : (a.profile === 'temel' ? 'Temel' : 'Dengeli')));
                const modeText = a.solveMode === 'kagitta' ? 'Kâğıtta' : 'Ekranda';

                const aGrade = revisionToGrade(aRev, '7');
                if (iconEl) iconEl.innerHTML = '<i class="fas fa-file-signature"></i>';
                if (eyebrowEl) {
                    const archived = aGrade === '7' && isHistoricalGrade7Scenario5(a);
                    eyebrowEl.textContent = `${aGrade}. Sınıf · ${examScopeLabel(a.examNumber || 1)} · Senaryo ${a.scenarioNumber || scNum} · ${archived ? 'Arşiv provası' : 'Yazılı Provası'}`;
                }

                const isEvaluating = (a.status === 'evaluating' || evalCount > 0 || a.evalQuestionIndex > 0);
                const targetStep = isEvaluating ? 'eval' : 'practice';

                if (titleEl) titleEl.textContent = isEvaluating ? 'Devam Eden Öz Değerlendirme' : 'Devam Eden Yazılı Prova';
                if (descEl) {
                    descEl.textContent = isEvaluating
                        ? 'Soruları çözdün; öz değerlendirme aşamasındasın.'
                        : 'Yazılı provan yarıda kaldı. Cevapların ve soru sıran güvenle saklanıyor.';
                }
                if (badgeEl) {
                    badgeEl.innerHTML = isEvaluating
                        ? `<i class="fas fa-balance-scale"></i> ${evalCount} / ${a.ids.length} Soru Değerlendirildi`
                        : `<i class="fas fa-tasks"></i> ${answeredCount} / ${a.ids.length} Soru Yanıtlandı`;
                }
                if (metaTagEl) metaTagEl.innerHTML = `<i class="fas fa-sliders-h"></i> ${esc(profileText)} · ${esc(modeText)}`;
                if (btnResumeLabel) btnResumeLabel.textContent = 'Devam Et';

                if (versionNoteEl) {
                    if (![CONTENT_REVISION, GRADE5_CONTENT_REVISION, GRADE6_CONTENT_REVISION].includes(aRev)) {
                        versionNoteEl.classList.remove('is-hidden');
                        versionNoteEl.style.display = 'block';
                        versionNoteEl.textContent = `Bu kayıt önceki içerik sürümüyle (${aRev}) kaldığın yerden sürdürülür. Yeni prova güncel V6 içeriğini kullanır.`;
                    } else {
                        versionNoteEl.classList.add('is-hidden');
                        versionNoteEl.style.display = 'none';
                        versionNoteEl.textContent = '';
                    }
                }

                if (btnResume) {
                    btnResume.onclick = async () => {
                        const targetRev = state.attempt?.contentRevision || '1';
                        if (loadedRevision !== targetRev) {
                            const ok = await loadData(targetRev);
                            if (!ok) return;
                        }
                        syncSharedHistoryOnly();
                        if (!state.attempt || state.attempt.routeKey !== a.routeKey) {
                            goToStep('choice', {replace:true}); return;
                        }
                        resumeAttemptScope(state.attempt);
                        if (targetStep === 'practice') setupPracticeNewMode = false;
                        goToStep(targetStep);
                    };
                }
            }
        } else {
            singleWorkCard.classList.add('is-hidden');
            singleWorkCard.style.display = 'none';
        }
    }

    // Geriye Uyumluluk Köprüsü: Testlerin aradığı seçicileri senkronize et
    if (savedStudyCard) {
        savedStudyCard.classList.toggle('is-hidden', !hasUnfinishedStudy);
        if (hasUnfinishedStudy) {
            const sRev = s.contentRevision || CONTENT_REVISION;
            const totalCards = s.totalCards || (sRev === '3.0.0' ? 24 : 34);
            const clampedIdx = Math.min(Math.max(0, s.cardIdx), totalCards - 1);
            const studyBadgeEl = $('saved-study-badge');
            if (studyBadgeEl) studyBadgeEl.textContent = `Konu ${clampedIdx + 1} / ${totalCards}`;
            const studyVersionNoteEl = $('saved-study-version-note');
            if (studyVersionNoteEl) {
                studyVersionNoteEl.classList.toggle('is-hidden', sRev === CONTENT_REVISION);
                studyVersionNoteEl.style.display = (sRev === CONTENT_REVISION) ? 'none' : 'block';
                studyVersionNoteEl.textContent = (sRev === CONTENT_REVISION) ? '' : `Bu kayıt önceki içerik sürümüyle (${sRev}) kaldığın yerden sürdürülür. Yeni konu çalışması güncel içerikle başlar.`;
            }
            const btnResumeStudy = $('btn-resume-saved-study');
            if (btnResumeStudy) {
                btnResumeStudy.onclick = async () => {
                    const targetRev = state.savedStudy?.contentRevision || CONTENT_REVISION;
                    if (loadedRevision !== targetRev) {
                        const ok = await loadData(targetRev);
                        if (!ok) return;
                    }
                    state.studyMode = 'free';
                    state.returnToSummary = false;
                    state.activeStudyRevision = targetRev;
                    state.studySessionIsFresh = false;
                    state.studyCardIdx = resumeStudyPosition();
                    goToStep('study');
                };
            }
        }
    }

    if (savedCard) {
        savedCard.classList.toggle('is-hidden', !hasUnfinishedAttempt);
        if (hasUnfinishedAttempt) {
            const aRev = a.contentRevision || '1';
            const answeredCount = a.ids.filter(qid => hasPracticeAnswer(qid, a)).length;
            const attemptBadgeEl = $('saved-attempt-badge');
            if (attemptBadgeEl) attemptBadgeEl.textContent = `${answeredCount} / ${a.ids.length} Yanıtlandı`;
            const attemptVersionNoteEl = $('saved-attempt-version-note');
            if (attemptVersionNoteEl) {
                attemptVersionNoteEl.classList.toggle('is-hidden', aRev === CONTENT_REVISION);
                attemptVersionNoteEl.style.display = (aRev === CONTENT_REVISION) ? 'none' : 'block';
                attemptVersionNoteEl.textContent = (aRev === CONTENT_REVISION) ? '' : `Bu kayıt önceki içerik sürümüyle (${aRev}) kaldığın yerden sürdürülür. Yeni prova güncel V6 içeriğini kullanır.`;
            }
            const btnResumeAttempt = $('btn-resume-saved-attempt');
            if (btnResumeAttempt) {
                btnResumeAttempt.onclick = async () => {
                    const targetRev = state.attempt?.contentRevision || '1';
                    if (loadedRevision !== targetRev) {
                        const ok = await loadData(targetRev);
                        if (!ok) return;
                    }
                    resumeAttemptScope(state.attempt);
                    setupPracticeNewMode = false;
                    goToStep('practice');
                };
            }
        }
    }
}

// --- V8.9.42: ÇİFT DERİNLİKLİ BİLGİ İSTASYONU (Hızlı Tekrar | Kapsamlı Hazırlık V3) + 3 ÖZEL SVG + SENARYOYA ÖZEL PDF ---
function focusedStudyContext(context) {
    const attempt = state.attempt;
    if (!context || !attempt || context.attempt !== attempt.routeKey ||
        Number(attempt.scenarioNumber) !== getActiveScenarioNumber() ||
        Number(attempt.examNumber || 1) !== getActiveExamNumber() ||
        attempt.contentRevision !== loadedRevision ||
        !['eval', 'summary'].includes(context.source) || !['quick', 'deep'].includes(context.depth)) return null;
    const related = getAttemptQuestions(attempt);
    if (context.source === 'eval') {
        if (!related.some(q => q.id === context.question && q.outcome_id === context.outcome)) return null;
    } else if (!attempt.finished || !related.some(q => q.outcome_id === context.outcome)) {
        return null;
    }

    const index = resolveQuickTarget(null, context.outcome, attempt.scenarioNumber);
    const deep = getActiveComprehensiveOutcomes().find(o => o.outcome_id === context.outcome);
    if ((context.depth === 'quick' && index < 0) || (context.depth === 'deep' && !deep)) return null;
    return { ...context, index, deep };
}

function applyFocusedStudy(context) {
    const {index, deep, ...stored} = context;
    state.focusedStudy = stored;
    state.evalReturn = context.source === 'eval';
    state.returnToSummary = true;
    state.studyMode = 'review';
    state.studyModeChosen = true;
    state.studyDepth = context.depth;
    state.quickOutcome = context.outcome;
    state.deepOutcomeId = deep?.outcome_id || null;
    state.studyCardIdx = Math.max(0, index);
    state.reviewCardIds = index >= 0 ? [CARDS[index].id] : [];
    if (state.evalReturn) state.attempt.evalQuestionIndex = state.attempt.ids.indexOf(context.question);
}

function hasSecondExam() {
    return loadedRevision === getActiveContentRevision() && !!DATA?.secondExam;
}

function getActiveExamNumber() {
    return state.selectedExam === '2' && hasSecondExam() ? 2 : 1;
}

function examScopeLabel(exam = getActiveExamNumber()) {
    return `1. Dönem ${exam}. Yazılı`;
}

function studyOnlyDocuments() {
    if (getActiveGrade() !== revisionToGrade(loadedRevision)) return [];
    return (DATA?.comprehensiveV3?.study_only_outcomes || []).filter(doc => (doc.exam || 1) === getActiveExamNumber());
}

function studyOnlyDocument(outcome) {
    return studyOnlyDocuments().find(doc => doc.outcome_id === outcome);
}

function restoreStudyOnlyContext(context) {
    if (!context || !['quick', 'deep'].includes(context.depth) ||
        context.exam !== getActiveExamNumber() || context.scenario !== getActiveScenarioNumber() ||
        !studyOnlyDocument(context.outcome)) return false;
    state.studyOnlyContext = context;
    state.studyDepth = context.depth;
    state.studyModeChosen = true;
    return true;
}

function openStudyOnlyOutcome(outcome, depth = 'quick') {
    const saved = {
        studyMode: state.studyMode, studyDepth: state.studyDepth, studyModeChosen: state.studyModeChosen,
        quickOutcome: state.quickOutcome, deepOutcomeId: state.deepOutcomeId, studyCardIdx: state.studyCardIdx
    };
    if (!restoreStudyOnlyContext({ outcome, depth, exam: getActiveExamNumber(), scenario: getActiveScenarioNumber() })) return;
    state.studyOnlyReturn = saved;
    state.focusedStudy = null;
    state.returnToSummary = state.evalReturn = false;
    window.FenUpNavigation?.record(true);
    goToStep('study');
}

function clearStudyOnlyContext() {
    if (!state.studyOnlyContext) return;
    if (state.studyOnlyReturn) Object.assign(state, state.studyOnlyReturn);
    state.studyOnlyContext = null;
    state.studyOnlyReturn = null;
    $('exam-view-study')?.classList.remove('study-only-active');
}

function exitStudyOnlyOutcome() {
    clearStudyOnlyContext();
    backStep('choice');
}

function bindStudyImageLoading(panel) {
    panel.querySelectorAll('.exam-visual-img').forEach(img => {
        const finish = () => {
            img.parentElement.classList.toggle('is-loaded', img.naturalWidth > 0);
            img.parentElement.classList.remove('is-loading');
        };
        if (img.complete) finish();
        else {
            img.addEventListener('load', finish, {once: true});
            img.addEventListener('error', finish, {once: true});
        }
    });
}

function renderStudyChecks(quickChecks, forPrint = false) {
    return quickChecks.length > 0 ? `
        <section class="${forPrint ? 'study-print-qchecks' : 'comp-block comp-qchecks-block'}">
            <h3 class="${forPrint ? 'study-print-block-title' : 'comp-block-title'}"><i class="fas fa-check-double"></i> Kendini Hızlı Kontrol Et${forPrint ? '' : ' <small style="font-weight:500;opacity:0.72;font-size:0.78em;">(Etkileşimli — PDF çıktısına dahil değildir)</small>'}</h3>
            <div class="${forPrint ? 'study-print-qchecks-list' : 'comp-qchecks-list'}">
                ${quickChecks.map((qc, idx) => `
                    <details class="${forPrint ? 'study-print-qc' : 'comp-quick-check'}"${forPrint ? ' open' : ''}>
                        <summary class="comp-qc-summary">
                            <span class="comp-qc-num">${idx + 1}</span>
                            <span class="comp-qc-q">${esc(qc.q)}</span>
                            <span class="comp-qc-toggle" aria-hidden="true">${forPrint ? '' : 'Yanıtı Gör'}</span>
                        </summary>
                        <div class="comp-qc-answer">
                            <strong>Yanıt:</strong> ${esc(qc.a)}
                        </div>
                    </details>
                `).join('')}
            </div>
        </section>
            ` : '';
}

function renderStudyOnlyView(studyView, cardPanelEl, chooserEl, cardsLayout) {
    const ctx = state.studyOnlyContext;
    const doc = studyOnlyDocument(ctx.outcome);
    if (!doc) { exitStudyOnlyOutcome(); return; }
    studyView?.classList.add('focused-study', 'study-only-active');
    studyView?.classList.remove('chooser-active');
    studyView?.classList.toggle('comprehensive-active', ctx.depth === 'deep');
    $('scene-yazili')?.classList.toggle('comprehensive-study-mode', ctx.depth === 'deep');
    cardPanelEl?.classList.toggle('comprehensive-mode', ctx.depth === 'deep');
    if (chooserEl) { chooserEl.classList.add('is-hidden'); chooserEl.style.display = 'none'; }
    if (cardsLayout) { cardsLayout.classList.remove('is-hidden'); cardsLayout.style.display = ''; }
    const switchEl = $('study-depth-switch');
    if (switchEl) {
        switchEl.classList.remove('is-hidden');
        switchEl.style.display = 'inline-flex';
    }
    const print = $('btn-study-pdf-download');
    if (print) {
        print.style.display = '';
        print.onclick = () => openStudyPrintPreview(print);
    }
    const fullscreen = $('btn-study-fullscreen');
    if (fullscreen) {
        setStudyFullscreenButton(fullscreen, studyView);
        fullscreen.onclick = toggleStudyFullscreen;
    }
    if ($('study-return-to-summary-box')) $('study-return-to-summary-box').style.display = 'none';
    const setDepth = depth => {
        if (depth === ctx.depth) return;
        restoreStudyOnlyContext({ ...ctx, depth });
        saveState();
        renderStudy(0);
        window.FenUpNavigation?.record(true);
    };
    const backBtn = $('btn-study-back-choice');
    if (backBtn) {
        backBtn.innerHTML = '<span>← Çalışma Seçimi</span>';
        backBtn.title = 'Çalışma Seçimi';
        backBtn.onclick = () => exitStudyOnlyOutcome();
    }
    const btnQ = $('btn-study-mode-quick');
    const btnD = $('btn-study-mode-deep');
    if (btnQ) {
        btnQ.classList.toggle('active', ctx.depth === 'quick');
        btnQ.setAttribute('aria-selected', String(ctx.depth === 'quick'));
        btnQ.onclick = () => setDepth('quick');
    }
    if (btnD) {
        btnD.classList.toggle('active', ctx.depth === 'deep');
        btnD.setAttribute('aria-selected', String(ctx.depth === 'deep'));
        btnD.onclick = () => setDepth('deep');
    }
    const banner = `<div class="exam-study-only-banner"><strong>Tam Ünite Çalışması (${esc(doc.outcome_id)})</strong> · ${esc(examScopeLabel())} sınavında sorulmaz (sınav kotası: 0).</div>`;
    if (ctx.depth === 'quick') {
        const qs = DATA?.quickSummaries?.[ctx.outcome];
        cardPanelEl.classList.remove('wide-table');
        if (qs) {
            const visHtml = (qs.visuals || []).map(v => renderComprehensiveVisualBlock({
                ...v,
                kind: v.kind || 'image',
                visual_type: v.visual_type || 'illustration',
                asset: v.asset,
                print_asset: v.print_asset || null,
                assetBase: v.assetBase || 'data/exam/grade-6/',
                caption: v.caption || v.short_title || '',
                alt: v.alt || v.caption || v.short_title || '',
                fit: v.fit || 'contain'
            }, { forPrint: false })).join('');
            cardPanelEl.innerHTML = banner + `
                <section class="study-card-content-area quick-section quick-outcome-section" data-outcome="${esc(doc.outcome_id)}">
                    <h3>${esc(doc.outcome_id)} · ${esc(qs.title || doc.short_title || doc.title)}</h3>
                    <ul class="quick-bullet-list">${(qs.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>
                    ${visHtml ? `<div class="quick-visual-wrap">${visHtml}</div>` : ''}
                </section>` + (doc.quick_checks_in_quick ? renderStudyChecks(doc.quick_checks) : '');
        } else {
            const cards = (DATA.allCards || []).filter(c => c.outcome_id === ctx.outcome);
            cardPanelEl.innerHTML = banner + cards.map((c, i) => {
                const path = c.visual?.asset ? appendAssetVersion((c.assetBase || ASSET_BASE) + c.visual.asset) : '';
                return `<section class="study-card-content-area quick-section" data-card="${esc(c.id)}" data-outcome="${esc(c.outcome_id)}">
                    ${i === 0 ? `<h3>${esc(doc.outcome_id)} · ${esc(doc.short_title || doc.title)}</h3><p>${esc(doc.title)}</p>` : ''}
                    ${visualCreditHtml(c.visual)}
                    ${studyBody(c, path, true, false, i === 0 ? (doc.short_title || '') : '')}
                </section>`;
            }).join('') + (doc.quick_checks_in_quick ? renderStudyChecks(doc.quick_checks) : '');
        }
        bindStudyImageLoading(cardPanelEl);
    } else {
        cardPanelEl.classList.remove('wide-table');
        const exercises = DATA?.questionPoolVersion === GRADE6_U1_POOL_VERSION
            ? DATA.allQuestions.filter(q => q.outcome_id === ctx.outcome && q.study_only) : [];
        const exercisesHtml = exercises.length ? `
            <section class="grade6-model-exercises">
                <h3>Model alıştırmaları</h3>
                ${exercises.map(q => `
                    <article class="comp-section" data-exercise="${esc(q.id)}">
                        <h4>${esc(q.title)}</h4>
                        <p>${esc(q.stem)}</p>
                        ${q.visual ? renderComprehensiveVisualBlock({visual_type: 'diagram_gallery', items: [q.visual]}) : ''}
                        <details><summary>Örnek cevabı aç</summary><p>${esc(getQuestionSampleAnswer(q))}</p></details>
                    </article>
                `).join('')}
            </section>` : '';
        cardPanelEl.innerHTML = banner + renderComprehensiveOutcomeHtml(doc, { forPrint: false }) + exercisesHtml;
        cardPanelEl.querySelectorAll('.comp-qc-toggle').forEach(btn => {
            btn.onclick = () => {
                const ans = btn.nextElementSibling;
                if (ans) ans.classList.toggle('is-open');
            };
        });
    }
    cardPanelEl.scrollTop = 0;
}

function openFocusedStudy(context) {
    const matched = focusedStudyContext(context);
    if (!matched) return;
    window.FenUpNavigation?.record(true);
    applyFocusedStudy(matched);
    goToStep('study');
}

function createStudyDepthChoices(outcome, source, question) {
    const wrapper = document.createElement('div');
    wrapper.className = 'exam-review-depth';
    wrapper.dataset.reviewOutcome = outcome;
    wrapper.setAttribute('role', 'group');
    wrapper.setAttribute('aria-label', outcome + ' çalışma seçenekleri');
    if (Number(state.attempt.scenarioNumber) !== getActiveScenarioNumber() ||
        Number(state.attempt.examNumber || 1) !== getActiveExamNumber() ||
        state.attempt.contentRevision !== loadedRevision) {
        wrapper.textContent = 'Bu çalışma içeriği açık prova senaryosuyla eşleşmiyor.';
        return wrapper;
    }
    const context = { attempt: state.attempt.routeKey, outcome, source, question };

    for (const [depth, label] of [['quick', 'Hızlı Tekrar'], ['deep', 'Kapsamlı Hazırlık']]) {
        const option = { ...context, depth };
        if (!focusedStudyContext(option)) {
            const notice = document.createElement('small');
            notice.className = 'exam-review-unavailable';
            notice.textContent = label + ' henüz hazır değil.';
            wrapper.append(notice);
            continue;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'exam-btn-secondary exam-review-depth-button';
        button.dataset.reviewDepth = depth;
        button.textContent = label;
        button.onclick = () => openFocusedStudy(option);
        wrapper.append(button);
    }
    return wrapper;
}

function configureFocusedStudyToolbar(context) {
    const button = $('btn-study-back-choice');
    if (!button) return;
    const label = context.source === 'eval' ? 'Değerlendirmeye dön' : 'Özete dön';
    const text = document.createElement('span');
    text.textContent = label;
    button.replaceChildren(text);
    button.title = label;
    button.onclick = () => {
        if (context.source === 'eval') {
            state.attempt.evalQuestionIndex = state.attempt.ids.indexOf(context.question);
        }
        state.focusedStudy = null;
        state.evalReturn = false;
        state.returnToSummary = false;
        state.studyMode = 'free';
        state.studyDepth = 'quick';
        goToStep(context.source, { replace: true });
    };
}

export function hasComprehensiveStudy() {
    return getActiveGrade() === revisionToGrade(loadedRevision) &&
        getActiveComprehensiveOutcomes().length > 0 && state.studyMode !== 'review';
}

export function getActiveComprehensiveOutcomes() {
    if (!Array.isArray(DATA?.comprehensiveV3?.outcomes)) return [];
    const activeScenario = getActiveScenario();
    const activeOutcomeIds = new Set((activeScenario?.allocation || []).map(a => a.outcome_id));
    return DATA.comprehensiveV3.outcomes
        .filter(o => activeOutcomeIds.size === 0 || activeOutcomeIds.has(o.outcome_id))
        .map(doc => {
            const visualDraft = currentGrade7VisualDraft();
            const visuals = visualDraft?.section_visuals[doc.outcome_id];
            if (visuals) return {...doc, sections: doc.sections.map((section, index) => ({
                ...section,
                featured_illustration: null,
                secondary_illustration: visualDraft.section_additional?.[section.id] || null,
                visual: visuals[index],
                table: visualDraft.section_tables[section.id] || section.table
            }))};

            const pilot = currentS5VisualPilot();
            if (!pilot) return doc;
            const outcome = doc.outcome_id;
            const visual = pilotIllustration(pilot, outcome);
            const sections = doc.sections.map(({ visual: priorVisual, ...section }, i) => ({
                ...section,
                ...(i === 0 && visual ? { visual } : {}),
                paragraphs: [...(section.paragraphs || []),
                    ...(i === 0 && pilot.teaching[outcome]?.deep ? [pilot.teaching[outcome].deep] : [])]
            }));
            return { ...doc, sections };
        })
        .sort((a, b) => {
            const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
            const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
            return (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
        });
}

export function setStudyDepth(depth) {
    const focus = focusedStudyContext(state.focusedStudy);
    if (focus) {
        const next = focusedStudyContext({ ...state.focusedStudy, depth });
        if (!next || next.depth === focus.depth) return;
        applyFocusedStudy(next);
        saveState();
        renderStudy(state.studyCardIdx);
        window.FenUpNavigation?.record(true);
        return;
    }
    let nextDepth = (depth === 'deep' && hasComprehensiveStudy()) ? 'deep' : 'quick';
    if (DATA?.questionPoolVersion === GRADE6_U1_POOL_VERSION || DATA?.questionPoolVersion === GRADE5_V8980_POOL_VERSION || currentS5VisualPilot() || currentGrade7VisualDraft()) {
        if (nextDepth === 'deep' && state.quickOutcome) {
            if (getActiveComprehensiveOutcomes().some(doc => doc.outcome_id === state.quickOutcome)) {
                state.deepOutcomeId = state.quickOutcome;
            } else {
                nextDepth = 'quick';
            }
        } else if (depth === 'quick' && state.studyDepth === 'deep') {
            state.quickOutcome = state.deepOutcomeId || '';
        }
    }
    state.studyModeChosen = true;
    if (state.studyDepth !== nextDepth) {
        state.studyDepth = nextDepth;
    }
    saveState();
    renderStudy(state.studyCardIdx || 0);
}

function renderComprehensiveSvgDiagram(svgId, forPrint = false) {
    const pCls = forPrint ? ' comp-custom-svg-print' : '';
    if (svgId === 'svg-space-debris-cycle') {
        return `
            <div class="comp-svg-box${pCls}" data-svg-id="svg-space-debris-cycle">
                <svg class="comp-custom-svg" viewBox="0 0 760 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Uzay kirliliği risk döngüsü diyagramı: Çarpışma, yeni küçük parçalar ve etkin uydu riski">
                    <defs>
                        <marker id="comp-arr-amber-${forPrint ? 'p' : 's'}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
                        </marker>
                        <marker id="comp-arr-red-${forPrint ? 'p' : 's'}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444"/>
                        </marker>
                        <marker id="comp-arr-sky-${forPrint ? 'p' : 's'}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
                        </marker>
                    </defs>
                    <rect class="comp-svg-bg" x="4" y="4" width="752" height="352" rx="18" fill="#0b132b" stroke="#334155" stroke-width="1.5"/>
                    <text class="comp-svg-title" x="380" y="34" text-anchor="middle" fill="#e2e8f0" font-size="16" font-weight="700">Yörüngede Uzay Kirliliği Zincirleme Risk Döngüsü</text>

                    <!-- Merkez Dünya ve Dönen Enkaz Yörüngesi -->
                    <g transform="translate(380,195)">
                        <circle cx="0" cy="0" r="92" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="6 5"/>
                        <g class="comp-svg-orbit">
                            <circle cx="0" cy="0" r="74" fill="none" stroke="#f59e0b" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="4 7"/>
                            <circle cx="74" cy="0" r="4.5" fill="#f59e0b"/>
                            <rect x="-78" y="-3" width="7" height="5" rx="1" fill="#ef4444"/>
                            <circle cx="0" cy="-74" r="3.5" fill="#fbbf24"/>
                            <circle cx="52" cy="52" r="3" fill="#94a3b8"/>
                            <circle cx="-50" cy="-54" r="3.5" fill="#f87171"/>
                        </g>
                        <circle cx="0" cy="0" r="44" fill="#1d4ed8" stroke="#60a5fa" stroke-width="2"/>
                        <path d="M -22 -14 C -10 -24, 12 -22, 18 -6 C 10 4, 24 14, 10 24 C -6 22, -24 12, -22 -14 Z" fill="#10b981" opacity="0.85"/>
                        <text x="0" y="5" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="700">DÜNYA</text>
                        <text class="comp-svg-muted" x="0" y="21" text-anchor="middle" fill="#bfdbfe" font-size="10">Alçak Yörünge</text>
                    </g>

                    <!-- Aşama 1 -->
                    <g transform="translate(28, 66)">
                        <rect class="comp-svg-card" x="0" y="0" width="218" height="92" rx="12" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
                        <text x="14" y="24" fill="#fbbf24" font-size="12" font-weight="800">1. YÖRÜNGEDE ÇARPIŞMA</text>
                        <text class="comp-svg-text" x="14" y="45" fill="#e2e8f0" font-size="12">İşlevsiz uydular ve roket</text>
                        <text class="comp-svg-text" x="14" y="63" fill="#e2e8f0" font-size="12">parçaları çok yüksek hızla</text>
                        <text class="comp-svg-text" x="14" y="81" fill="#e2e8f0" font-size="12">birbirine çarpar.</text>
                    </g>

                    <!-- Aşama 2 -->
                    <g transform="translate(514, 66)">
                        <rect class="comp-svg-card" x="0" y="0" width="218" height="92" rx="12" fill="#1e293b" stroke="#ef4444" stroke-width="2"/>
                        <text x="14" y="24" fill="#f87171" font-size="12" font-weight="800">2. YENİ KÜÇÜK PARÇALAR</text>
                        <text class="comp-svg-text" x="14" y="45" fill="#e2e8f0" font-size="12">Tek bir çarpışma yüzlerce</text>
                        <text class="comp-svg-text" x="14" y="63" fill="#e2e8f0" font-size="12">yüksek hızlı metal ve boya</text>
                        <text class="comp-svg-text" x="14" y="81" fill="#e2e8f0" font-size="12">enkazı üretir.</text>
                    </g>

                    <!-- Aşama 3 -->
                    <g transform="translate(250, 294)">
                        <rect class="comp-svg-card" x="0" y="0" width="260" height="54" rx="12" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
                        <text x="130" y="21" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">3. ETKİN UYDU VE ISS RİSKİ ARTAR</text>
                        <text class="comp-svg-text" x="130" y="40" text-anchor="middle" fill="#e2e8f0" font-size="11.5">Çalışan uydular hasar görebilir, yeni çarpışma riski büyür</text>
                    </g>

                    <!-- Döngü Okları -->
                    <path d="M 248 94 Q 380 48 510 94" fill="none" stroke="#f59e0b" stroke-width="2.5" marker-end="url(#comp-arr-amber-${forPrint ? 'p' : 's'})"/>
                    <path d="M 624 160 Q 624 270 516 314" fill="none" stroke="#ef4444" stroke-width="2.5" marker-end="url(#comp-arr-red-${forPrint ? 'p' : 's'})"/>
                    <path d="M 246 314 Q 132 270 132 164" fill="none" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#comp-arr-sky-${forPrint ? 'p' : 's'})"/>
                </svg>
            </div>
        `;
    }

    if (svgId === 'svg-star-lifecycle-dual') {
        const sfx = forPrint ? 'p' : 's';
        return `
            <div class="comp-svg-box${pCls}" data-svg-id="svg-star-lifecycle-dual">
                <svg class="comp-custom-svg" viewBox="0 0 920 430" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Yıldızların yaşam döngüsü infografik şeması: Bulutsudan küçük ve büyük kütleli yıldızların iki ayrı yolu">
                    <defs>
                        <linearGradient id="sl-bg-${sfx}" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#070d1f"/>
                            <stop offset="50%" stop-color="#0f172a"/>
                            <stop offset="100%" stop-color="#131032"/>
                        </linearGradient>
                        <radialGradient id="sl-neb-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#f0abfc"/>
                            <stop offset="55%" stop-color="#a855f7" stop-opacity="0.8"/>
                            <stop offset="100%" stop-color="#581c87" stop-opacity="0"/>
                        </radialGradient>
                        <radialGradient id="sl-proto-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#fef9c3"/>
                            <stop offset="50%" stop-color="#f59e0b"/>
                            <stop offset="100%" stop-color="#b45309" stop-opacity="0"/>
                        </radialGradient>
                        <radialGradient id="sl-sun-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="45%" stop-color="#fde047"/>
                            <stop offset="100%" stop-color="#ea580c"/>
                        </radialGradient>
                        <radialGradient id="sl-giant-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#fed7aa"/>
                            <stop offset="55%" stop-color="#ea580c"/>
                            <stop offset="100%" stop-color="#9a3412"/>
                        </radialGradient>
                        <radialGradient id="sl-blue-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="45%" stop-color="#60a5fa"/>
                            <stop offset="100%" stop-color="#1d4ed8"/>
                        </radialGradient>
                        <radialGradient id="sl-super-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#fca5a5"/>
                            <stop offset="55%" stop-color="#dc2626"/>
                            <stop offset="100%" stop-color="#7f1d1d"/>
                        </radialGradient>
                        <radialGradient id="sl-wd-${sfx}" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stop-color="#ffffff"/>
                            <stop offset="60%" stop-color="#bae6fd"/>
                            <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
                        </radialGradient>
                        <marker id="sl-arr-gold-${sfx}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
                        </marker>
                        <marker id="sl-arr-org-${sfx}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb923c"/>
                        </marker>
                        <marker id="sl-arr-purp-${sfx}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc"/>
                        </marker>
                    </defs>

                    <rect class="comp-svg-bg" x="4" y="4" width="912" height="422" rx="20" fill="url(#sl-bg-${sfx})" stroke="#334155" stroke-width="1.6"/>
                    <!-- Arka plan yıldız tozu -->
                    <g opacity="0.45" fill="#e2e8f0">
                        <circle cx="48" cy="54" r="1.2"/><circle cx="155" cy="76" r="1"/><circle cx="295" cy="48" r="1.3"/>
                        <circle cx="870" cy="58" r="1.2"/><circle cx="820" cy="390" r="1.1"/><circle cx="90" cy="365" r="1.2"/>
                        <circle cx="215" cy="340" r="1"/><circle cx="445" cy="195" r="1.1"/><circle cx="670" cy="196" r="1.2"/>
                    </g>

                    <text class="comp-svg-title" x="460" y="34" text-anchor="middle" fill="#f8fafc" font-size="16.5" font-weight="800">Yıldızların Yaşam Döngüsü: Başlangıç Kütlesine Göre İki Farklı Yol</text>

                    <!-- ÜST KOL ŞERİDİ ARKA PLANI -->
                    <rect class="comp-svg-lane-top" x="328" y="54" width="566" height="142" rx="16" fill="#0c2540" fill-opacity="0.52" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="1.2"/>
                    <rect class="comp-svg-pill-top" x="342" y="64" width="388" height="24" rx="12" fill="#0369a1" fill-opacity="0.75"/>
                    <text x="536" y="80" text-anchor="middle" fill="#e0f2fe" font-size="11.5" font-weight="800">ÜST KOL · Küçük Kütleli Yıldız (Güneş Benzeri · Daha Uzun Ömür)</text>

                    <!-- ALT KOL ŞERİDİ ARKA PLANI -->
                    <rect class="comp-svg-lane-bot" x="328" y="212" width="566" height="170" rx="16" fill="#2c142c" fill-opacity="0.48" stroke="#f97316" stroke-opacity="0.38" stroke-width="1.2"/>
                    <rect class="comp-svg-pill-bot" x="342" y="222" width="406" height="24" rx="12" fill="#c2410c" fill-opacity="0.78"/>
                    <text x="545" y="238" text-anchor="middle" fill="#ffedd5" font-size="11.5" font-weight="800">ALT KOL · Büyük Kütleli Yıldız (Hızlı Yakıt Tüketimi · Kısa Ömür)</text>

                    <!-- ORTAK BAŞLANGIÇ: BULUTSU -> ÖNYILDIZ -->
                    <g transform="translate(24,162)">
                        <rect class="comp-svg-card" x="0" y="0" width="118" height="104" rx="16" fill="#172038" stroke="#a855f7" stroke-width="2"/>
                        <circle class="comp-svg-pulse" cx="59" cy="38" r="24" fill="url(#sl-neb-${sfx})"/>
                        <ellipse cx="59" cy="38" rx="18" ry="10" transform="rotate(-24 59 38)" fill="none" stroke="#e879f9" stroke-width="1.4" opacity="0.8"/>
                        <circle cx="59" cy="38" r="6" fill="#f5d0fe"/>
                        <text class="comp-svg-text" x="59" y="76" text-anchor="middle" fill="#f8fafc" font-size="12.5" font-weight="800">Bulutsu</text>
                        <text class="comp-svg-muted" x="59" y="92" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Gaz ve Toz</text>
                    </g>

                    <line x1="144" y1="214" x2="170" y2="214" stroke="#38bdf8" stroke-width="2.4" marker-end="url(#sl-arr-gold-${sfx})"/>

                    <g transform="translate(174,162)">
                        <rect class="comp-svg-card" x="0" y="0" width="116" height="104" rx="16" fill="#172038" stroke="#f59e0b" stroke-width="2"/>
                        <circle class="comp-svg-pulse" cx="58" cy="38" r="22" fill="url(#sl-proto-${sfx})"/>
                        <ellipse cx="58" cy="38" rx="22" ry="6" transform="rotate(-15 58 38)" fill="none" stroke="#fde047" stroke-width="1.6"/>
                        <circle cx="58" cy="38" r="7.5" fill="#fef08a"/>
                        <text class="comp-svg-text" x="58" y="76" text-anchor="middle" fill="#f8fafc" font-size="12.5" font-weight="800">Önyıldız</text>
                        <text class="comp-svg-muted" x="58" y="92" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Sıkışan Çekirdek</text>
                    </g>

                    <!-- İki Kola Akıcı Dallanma -->
                    <path d="M 292 198 C 314 198, 310 140, 338 140" fill="none" stroke="#38bdf8" stroke-width="2.6" marker-end="url(#sl-arr-gold-${sfx})"/>
                    <path d="M 292 230 C 314 230, 310 308, 338 308" fill="none" stroke="#fb923c" stroke-width="2.6" marker-end="url(#sl-arr-org-${sfx})"/>

                    <!-- ÜST KOL ADIMLARI -->
                    <g transform="translate(342,98)">
                        <rect class="comp-svg-card" x="0" y="0" width="118" height="86" rx="13" fill="#13223b" stroke="#facc15" stroke-width="1.8"/>
                        <circle cx="59" cy="30" r="14" fill="url(#sl-sun-${sfx})"/>
                        <text class="comp-svg-text" x="59" y="60" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Küçük Kütleli</text>
                        <text class="comp-svg-muted" x="59" y="75" text-anchor="middle" fill="#cbd5e1" font-size="10">Yıldız (Güneş)</text>
                    </g>
                    <line x1="462" y1="141" x2="482" y2="141" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#sl-arr-gold-${sfx})"/>

                    <g transform="translate(486,98)">
                        <rect class="comp-svg-card" x="0" y="0" width="116" height="86" rx="13" fill="#13223b" stroke="#f97316" stroke-width="1.8"/>
                        <circle cx="58" cy="30" r="18" fill="url(#sl-giant-${sfx})"/>
                        <text class="comp-svg-text" x="58" y="61" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Kırmızı Dev</text>
                        <text class="comp-svg-muted" x="58" y="75" text-anchor="middle" fill="#cbd5e1" font-size="10">Genişler</text>
                    </g>
                    <line x1="604" y1="141" x2="624" y2="141" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#sl-arr-gold-${sfx})"/>

                    <g transform="translate(628,98)">
                        <rect class="comp-svg-card" x="0" y="0" width="122" height="86" rx="13" fill="#13223b" stroke="#2dd4bf" stroke-width="1.8"/>
                        <circle cx="61" cy="30" r="17" fill="none" stroke="#2dd4bf" stroke-width="3.5" stroke-dasharray="5 2.5"/>
                        <circle cx="61" cy="30" r="11" fill="none" stroke="#f472b6" stroke-width="1.8" opacity="0.8"/>
                        <circle cx="61" cy="30" r="4" fill="#ffffff"/>
                        <text class="comp-svg-text" x="61" y="61" text-anchor="middle" fill="#f8fafc" font-size="11.2" font-weight="800">Gezegenimsi</text>
                        <text class="comp-svg-muted" x="61" y="75" text-anchor="middle" fill="#cbd5e1" font-size="10">Bulutsu</text>
                    </g>
                    <line x1="752" y1="141" x2="770" y2="141" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#sl-arr-gold-${sfx})"/>

                    <g transform="translate(774,98)">
                        <rect class="comp-svg-card" x="0" y="0" width="108" height="86" rx="13" fill="#13223b" stroke="#bae6fd" stroke-width="2"/>
                        <circle cx="54" cy="30" r="16" fill="url(#sl-wd-${sfx})"/>
                        <circle cx="54" cy="30" r="7" fill="#ffffff" stroke="#38bdf8" stroke-width="1.5"/>
                        <text class="comp-svg-text" x="54" y="61" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Beyaz Cüce</text>
                        <text class="comp-svg-muted" x="54" y="75" text-anchor="middle" fill="#cbd5e1" font-size="10">Son Kalıntı</text>
                    </g>

                    <!-- ALT KOL ADIMLARI -->
                    <g transform="translate(342,258)">
                        <rect class="comp-svg-card" x="0" y="0" width="118" height="106" rx="13" fill="#1c1836" stroke="#60a5fa" stroke-width="1.8"/>
                        <circle cx="59" cy="36" r="17" fill="url(#sl-blue-${sfx})"/>
                        <text class="comp-svg-text" x="59" y="72" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Büyük Kütleli</text>
                        <text class="comp-svg-muted" x="59" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10">Mavi-Beyaz Yıldız</text>
                    </g>
                    <line x1="462" y1="311" x2="482" y2="311" stroke="#fb923c" stroke-width="2.2" marker-end="url(#sl-arr-org-${sfx})"/>

                    <g transform="translate(486,258)">
                        <rect class="comp-svg-card" x="0" y="0" width="116" height="106" rx="13" fill="#1c1836" stroke="#ef4444" stroke-width="1.8"/>
                        <circle cx="58" cy="36" r="21" fill="url(#sl-super-${sfx})"/>
                        <text class="comp-svg-text" x="58" y="72" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Kırmızı</text>
                        <text class="comp-svg-muted" x="58" y="88" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Süperdev</text>
                    </g>
                    <line x1="604" y1="311" x2="624" y2="311" stroke="#fb923c" stroke-width="2.2" marker-end="url(#sl-arr-org-${sfx})"/>

                    <g transform="translate(628,258)">
                        <rect class="comp-svg-card" x="0" y="0" width="106" height="106" rx="13" fill="#1c1836" stroke="#f59e0b" stroke-width="2"/>
                        <polygon class="comp-svg-pulse" points="53,12 59,28 76,22 64,35 74,50 58,42 53,58 48,42 32,50 42,35 30,22 47,28" fill="#fbbf24"/>
                        <circle cx="53" cy="35" r="7" fill="#ffffff"/>
                        <text class="comp-svg-text" x="53" y="74" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Süpernova</text>
                        <text class="comp-svg-muted" x="53" y="89" text-anchor="middle" fill="#cbd5e1" font-size="10">Şiddetli Patlama</text>
                    </g>

                    <!-- Alternatif Dallanma: Nötron Yıldızı VEYA Kara Delik -->
                    <path d="M 736 294 L 770 278" fill="none" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#sl-arr-gold-${sfx})"/>
                    <path d="M 736 328 L 770 344" fill="none" stroke="#c084fc" stroke-width="2.2" marker-end="url(#sl-arr-purp-${sfx})"/>
                    <rect x="735" y="302" width="36" height="18" rx="7" fill="#f59e0b"/>
                    <text x="753" y="314" text-anchor="middle" fill="#0f172a" font-size="9.5" font-weight="900">VEYA</text>

                    <g transform="translate(774,252)">
                        <rect class="comp-svg-card" x="0" y="0" width="110" height="54" rx="11" fill="#1c1836" stroke="#38bdf8" stroke-width="1.8"/>
                        <line x1="12" y1="42" x2="32" y2="12" stroke="#7dd3fc" stroke-width="2.2" opacity="0.85"/>
                        <circle cx="22" cy="27" r="7.5" fill="#38bdf8"/>
                        <circle cx="22" cy="27" r="3" fill="#ffffff"/>
                        <text class="comp-svg-text" x="70" y="24" text-anchor="middle" fill="#f8fafc" font-size="11.2" font-weight="800">Nötron</text>
                        <text class="comp-svg-muted" x="70" y="39" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Yıldızı</text>
                    </g>

                    <g transform="translate(774,316)">
                        <rect class="comp-svg-card" x="0" y="0" width="110" height="54" rx="11" fill="#1c1836" stroke="#c084fc" stroke-width="1.8"/>
                        <ellipse cx="22" cy="27" rx="16" ry="5.5" transform="rotate(-20 22 27)" fill="none" stroke="#f59e0b" stroke-width="2.2"/>
                        <circle cx="22" cy="27" r="7.5" fill="#020617" stroke="#c084fc" stroke-width="1.5"/>
                        <text class="comp-svg-text" x="70" y="24" text-anchor="middle" fill="#f8fafc" font-size="11.2" font-weight="800">Kara</text>
                        <text class="comp-svg-muted" x="70" y="39" text-anchor="middle" fill="#cbd5e1" font-size="10.5">Delik</text>
                    </g>

                    <text class="comp-svg-muted" x="460" y="408" text-anchor="middle" fill="#cbd5e1" font-size="11.5" font-weight="600">Not: Nötron yıldızı ve kara delik peş peşe değil, çekirdek kütlesine göre oluşan alternatif sonlardır.</text>
                </svg>
            </div>
        `;
    }

    if (svgId === 'svg-cosmic-address') {
        return `
            <div class="comp-svg-box${pCls}" data-svg-id="svg-cosmic-address">
                <svg class="comp-custom-svg" viewBox="0 0 800 430" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kozmik adres iç içe kapsama halkaları: Dünya, Güneş Sistemi, Samanyolu Avcı Kolu ve Evren">
                    <rect class="comp-svg-bg" x="4" y="4" width="792" height="422" rx="20" fill="#0b132b" stroke="#334155" stroke-width="1.6"/>
                    <text class="comp-svg-title" x="400" y="34" text-anchor="middle" fill="#f8fafc" font-size="16.5" font-weight="800">Dünya’nın Kozmik Adresi (İç İçe Kapsama Düzeni)</text>

                    <!-- 1. En Dış Halka: EVREN -->
                    <ellipse class="comp-svg-ring-outer" cx="400" cy="224" rx="366" ry="164" fill="#1e1b4b" fill-opacity="0.68" stroke="#818cf8" stroke-width="2.4"/>
                    <rect class="comp-svg-label-pill" x="218" y="68" width="364" height="36" rx="18" fill="#0f172a" stroke="#818cf8" stroke-width="1.5"/>
                    <text class="comp-svg-pill-title" x="400" y="84" text-anchor="middle" fill="#c7d2fe" font-size="12.5" font-weight="800">EVREN</text>
                    <text class="comp-svg-muted" x="400" y="98" text-anchor="middle" fill="#a5b4fc" font-size="10.2">Milyarlarca galaksi, tüm madde, enerji ve uzay</text>

                    <!-- 2. Halka: SAMANYOLU GALAKSİSİ -->
                    <ellipse class="comp-svg-ring-mid" cx="400" cy="248" rx="284" ry="124" fill="#172554" fill-opacity="0.82" stroke="#38bdf8" stroke-width="2.4"/>
                    <rect class="comp-svg-label-pill" x="224" y="134" width="352" height="36" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>
                    <text class="comp-svg-pill-title" x="400" y="150" text-anchor="middle" fill="#7dd3fc" font-size="12.5" font-weight="800">SAMANYOLU GALAKSİSİ (Avcı / Orion Kolu)</text>
                    <text class="comp-svg-muted" x="400" y="164" text-anchor="middle" fill="#bae6fd" font-size="10.2">Sarmal yapılı gök ada · Milyarlarca yıldız</text>

                    <!-- 3. Halka: GÜNEŞ SİSTEMİ -->
                    <ellipse class="comp-svg-ring-inner" cx="400" cy="276" rx="194" ry="82" fill="#0f172a" fill-opacity="0.92" stroke="#f59e0b" stroke-width="2.4"/>
                    <rect class="comp-svg-label-pill" x="282" y="206" width="236" height="34" rx="17" fill="#1e293b" stroke="#f59e0b" stroke-width="1.5"/>
                    <text class="comp-svg-pill-title" x="400" y="221" text-anchor="middle" fill="#fde047" font-size="12" font-weight="800">GÜNEŞ SİSTEMİ</text>
                    <text class="comp-svg-muted" x="400" y="234" text-anchor="middle" fill="#fef08a" font-size="10">Güneş + 8 Gezegen + Uydular</text>

                    <!-- 4. Merkez: DÜNYA -->
                    <g transform="translate(400,296)">
                        <circle class="comp-svg-pulse" cx="0" cy="0" r="38" fill="#2563eb" opacity="0.32"/>
                        <circle cx="0" cy="0" r="28" fill="#1d4ed8" stroke="#60a5fa" stroke-width="2.2"/>
                        <path d="M -13 -8 C -5 -16, 8 -13, 12 -2 C 6 5, 13 10, 5 15 C -5 14, -15 7, -13 -8 Z" fill="#10b981"/>
                        <text x="0" y="4" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="800">DÜNYA</text>
                    </g>

                    <text class="comp-svg-muted" x="400" y="410" text-anchor="middle" fill="#cbd5e1" font-size="12" font-weight="700">Kapsama Sırası: Dünya ⊂ Güneş Sistemi ⊂ Samanyolu Galaksisi (Avcı Kolu) ⊂ Evren</text>
                </svg>
            </div>
        `;
    }
    return '';
}

function renderComprehensivePanelCaptionsHtml(visual, forPrint = false) {
    if (!visual) return '';
    const shortTitle = visual.short_title || '';
    const layout = visual.panel_layout || '';
    const panels = Array.isArray(visual.panel_captions) ? visual.panel_captions : [];
    const tags = Array.isArray(visual.caption_tags) ? visual.caption_tags : [];

    if (!shortTitle && panels.length === 0 && tags.length === 0) {
        return visual.caption ? `<figcaption>${esc(visual.caption)}</figcaption>` : '';
    }

    const wrapCls = forPrint ? 'study-print-caption-bar' : 'comp-visual-caption-bar';
    const titleCls = forPrint ? 'study-print-short-title' : 'comp-visual-short-title';
    const gridCls = forPrint
        ? `study-print-panel-captions ${layout}`
        : `comp-panel-captions ${layout}`;
    const cardCls = forPrint ? 'study-print-panel-cap' : 'comp-panel-cap';
    const tagsCls = forPrint ? 'study-print-caption-tags' : 'comp-caption-tags';
    const tagCls = forPrint ? 'study-print-caption-tag' : 'comp-caption-tag';

    return `
        <figcaption class="${wrapCls}">
            ${shortTitle ? `<div class="${titleCls}">${esc(shortTitle)}</div>` : ''}
            ${panels.length > 0 ? `
                <div class="${gridCls}">
                    ${panels.map(p => `
                        <div class="${cardCls} tone-${esc(p.tone || 'info')}">
                            <strong class="comp-panel-cap-title">${esc(p.title || '')}</strong>
                            <span class="comp-panel-cap-detail">${esc(p.detail || '')}</span>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            ${tags.length > 0 ? `
                <div class="${tagsCls}">
                    ${tags.map(t => `<span class="${tagCls}">${esc(t)}</span>`).join('')}
                </div>
            ` : ''}
        </figcaption>
    `;
}

function renderComprehensiveFigureHtml(assetPath, captionOrVisual, options = {}) {
    if (!assetPath) return '';
    const forPrint = !!options.forPrint;
    const isVisualObj = captionOrVisual && typeof captionOrVisual === 'object';
    if (forPrint && isVisualObj && captionOrVisual.print_alt_pending && !captionOrVisual.print_asset) return '';
    const chosenAsset = (forPrint && isVisualObj && captionOrVisual.print_asset) ? captionOrVisual.print_asset : assetPath;
    const isSvg = chosenAsset.toLowerCase().endsWith('.svg');
    const isIllustration = !!options.isIllustration;
    const PRINT_SVG_LIGHT_MAP = {
        'assets/force-compare.svg': 'assets/force-compare-print.svg',
        'assets/distance-compare.svg': 'assets/distance-compare-print.svg'
    };
    const resolvedAsset = (forPrint && PRINT_SVG_LIGHT_MAP[chosenAsset]) ? PRINT_SVG_LIGHT_MAP[chosenAsset] : chosenAsset;
    const basePrefix = (isVisualObj && captionOrVisual.assetBase) ? captionOrVisual.assetBase : ASSET_BASE;
    const fullSrc = basePrefix + resolvedAsset + '?v=' + CONTENT_V6_VERSION;
    const fallbackSrc = options.fallbackAsset ? (basePrefix + options.fallbackAsset + '?v=' + CONTENT_V6_VERSION) : '';
    const captionText = isVisualObj
        ? (captionOrVisual.short_title || captionOrVisual.caption || '')
        : (captionOrVisual || '');
    const figCls = forPrint
        ? `study-print-figure${isSvg ? ' is-svg' : ''}${isIllustration ? ' is-illustration' : ''}`
        : `comp-figure${isSvg ? ' comp-figure-svg' : ''}${isIllustration ? ' comp-figure-illustration' : ''}`;
    const lbAttrs = !forPrint
        ? ` data-lightbox-src="${esc(fullSrc)}" data-lightbox-alt="${esc(captionText)}" data-lightbox-caption="${esc(captionText)}" title="Tam ekran büyütmek için tıklayın"`
        : '';
    const fbAttrs = fallbackSrc
        ? ` data-fallback-src="${esc(fallbackSrc)}" onerror="if(this.dataset.fallbackSrc&&!this.dataset.fbUsed){this.dataset.fbUsed='1';this.src=this.dataset.fallbackSrc;}"`
        : '';
    const captionHtml = isVisualObj
        ? renderComprehensivePanelCaptionsHtml(captionOrVisual, forPrint)
        : (captionText ? `<figcaption>${esc(captionText)}</figcaption>` : '');

    const cropCls = options.crop ? ` class="crop-${esc(options.crop)}"` : '';

    return `
        <figure class="${figCls}">
            <div class="${forPrint ? 'study-print-img-wrap' : 'comp-img-frame'}"${lbAttrs}>
                <img${cropCls} src="${esc(fullSrc)}" alt="${esc(captionText || 'Eğitsel görsel')}" loading="eager"${fbAttrs}>
                ${!forPrint ? '<span class="comp-zoom-pill"><i class="fas fa-search-plus"></i> Büyüt</span>' : ''}
            </div>
            ${captionHtml}
        </figure>
    `;
}

function renderComprehensiveVisualBlock(visual, options = {}) {
    if (!visual) return '';
    const forPrint = !!options.forPrint;
    const parts = [];
    const vt = visual.visual_type;

    if (vt === 'illustration' || vt === 'illustration_plus_svg') {
        parts.push(renderComprehensiveFigureHtml(visual.asset, visual, {
            forPrint,
            isIllustration: true,
            fallbackAsset: visual.fallback_asset || ''
        }));
        const svgId = visual.svg_diagram_id || visual.secondary_svg_id;
        if (svgId) {
            parts.push(renderComprehensiveSvgDiagram(svgId, forPrint));
        }
    } else if (vt === 'photo' || vt === 'photo_plus_svg') {
        parts.push(renderComprehensiveFigureHtml(visual.asset, visual.caption || visual, {
            forPrint,
            isIllustration: false,
            fallbackAsset: visual.fallback_asset || ''
        }));
        if (visual.svg_diagram_id) {
            parts.push(renderComprehensiveSvgDiagram(visual.svg_diagram_id, forPrint));
        }
    } else if (vt === 'svg_diagram') {
        if (visual.svg_diagram_id) {
            parts.push(`
                <figure class="${forPrint ? 'study-print-figure is-custom-svg' : 'comp-figure comp-figure-custom-svg'}">
                    ${renderComprehensiveSvgDiagram(visual.svg_diagram_id, forPrint)}
                    ${visual.caption ? `<figcaption>${esc(visual.caption)}</figcaption>` : ''}
                </figure>
            `);
        } else if (visual.asset) {
            parts.push(renderComprehensiveFigureHtml(visual.asset, visual.caption, {
                forPrint,
                isIllustration: false,
                fallbackAsset: visual.fallback_asset || ''
            }));
        }
    } else if (vt === 'photo_gallery' || vt === 'svg_gallery' || vt === 'diagram_gallery') {
        const items = Array.isArray(visual.items) ? visual.items : [];
        if (items.length > 0) {
            const isSvgGal = vt === 'svg_gallery';
            const isDiagramGal = vt === 'diagram_gallery' || visual.fit === 'contain';
            const colCount = items.length >= 4 ? 4 : Math.min(items.length, 3);
            const galleryCls = forPrint
                ? `study-print-gallery ${isSvgGal ? 'study-print-gallery-svg' : (isDiagramGal ? 'study-print-gallery-diagram' : `study-print-gallery-photo cols-${Math.min(items.length, 3)}`)}`
                : `comp-gallery ${isSvgGal ? 'comp-gallery-svg' : (isDiagramGal ? 'comp-gallery-diagram' : `comp-gallery-photo cols-${colCount}`)}`;
            parts.push(`
                <div class="${galleryCls}">
                    ${items.map(it => renderComprehensiveFigureHtml(it.asset, it.caption, {
                        forPrint,
                        isIllustration: false,
                        fallbackAsset: it.fallback_asset || '',
                        crop: it.crop || ''
                    })).join('')}
                </div>
            `);
        }
    }

    return parts.join('');
}

function renderComprehensiveOutcomeHtml(outcome, options = {}) {
    if (!outcome) return '';
    const forPrint = !!options.forPrint;
    const roadmap = Array.isArray(outcome.roadmap) ? outcome.roadmap : [];
    const sections = Array.isArray(outcome.sections) ? outcome.sections : [];
    const tables = Array.isArray(outcome.comparison_tables) ? outcome.comparison_tables : [];
    const examples = Array.isArray(outcome.daily_life_examples) ? outcome.daily_life_examples : [];
    const watchouts = Array.isArray(outcome.exam_watchouts) ? outcome.exam_watchouts : [];
    const quickChecks = Array.isArray(outcome.quick_checks) ? outcome.quick_checks : [];
    const labBridge = outcome.lab_bridge || null;

    // Yol haritasında bölüm ID'siyle eşleşmeyen son adımı (ör. fb721-deney, fb722-deney) lab köprüsüne bağla
    const sectionIds = new Set(sections.map(s => s.id).filter(Boolean));
    const unmatchedRoadmapIds = roadmap.map(r => r.id).filter(id => id && !sectionIds.has(id));
    const labRoadmapId = unmatchedRoadmapIds[0] || '';

    return `
        <div class="${forPrint ? 'study-print-outcome' : 'comp-outcome-doc'}" data-outcome-id="${esc(outcome.outcome_id)}">
            <!-- 1. Ana Fikir Özeti (Hero Bandı) -->
            <header class="${forPrint ? 'study-print-hero' : 'comp-hero-band'}">
                <div class="${forPrint ? 'study-print-hero-meta' : 'comp-hero-meta'}">
                    <span class="${forPrint ? 'study-print-badge' : 'comp-outcome-badge'}">${esc(outcome.outcome_id)}</span>
                    ${outcome.unit_title ? `<span class="${forPrint ? 'study-print-unit' : 'comp-unit-pill'}">${esc(outcome.unit_title)}</span>` : ''}
                    ${outcome.book_pages ? `<span class="${forPrint ? 'study-print-meta-chip' : 'comp-meta-chip'}"><i class="fas fa-book"></i> MEB Ders Kitabı s. ${esc(outcome.book_pages)}</span>` : ''}
                    ${outcome.estimated_minutes ? `<span class="${forPrint ? 'study-print-meta-chip' : 'comp-meta-chip'}"><i class="far fa-clock"></i> ~${esc(outcome.estimated_minutes)} dk</span>` : ''}
                </div>
                <h2 class="${forPrint ? 'study-print-outcome-title' : 'comp-outcome-title'}">${esc(outcome.short_title || outcome.title)}</h2>
                ${outcome.title && outcome.short_title && outcome.title !== outcome.short_title ? `<p class="${forPrint ? 'study-print-outcome-subtitle' : 'comp-outcome-subtitle'}">${esc(outcome.title)}</p>` : ''}
                ${outcome.hero_summary ? `<p class="${forPrint ? 'study-print-hero-summary' : 'comp-hero-summary'}">${esc(outcome.hero_summary)}</p>` : ''}
                ${Array.isArray(outcome.key_concepts) && outcome.key_concepts.length > 0 ? `
                    <div class="${forPrint ? 'study-print-concepts' : 'comp-concepts-row'}">
                        ${outcome.key_concepts.map(k => `<span class="${forPrint ? 'study-print-concept-chip' : 'comp-concept-chip'}">${esc(k)}</span>`).join('')}
                    </div>
                ` : ''}
            </header>

            <!-- 1b. Tıklanabilir Yol Haritası (V4) -->
            ${roadmap.length > 0 ? `
                <nav class="${forPrint ? 'study-print-roadmap' : 'comp-roadmap'}" aria-label="Konu Yol Haritası">
                    <div class="${forPrint ? 'study-print-roadmap-label' : 'comp-roadmap-title'}"><i class="fas fa-route"></i> Konu Yol Haritası</div>
                    <div class="${forPrint ? 'study-print-roadmap-steps' : 'comp-roadmap-steps'}">
                        ${roadmap.map((r, idx) => `
                            ${forPrint
                                ? `<span class="study-print-roadmap-step"><b>${esc(r.step || (idx + 1))}</b> ${esc(r.label)}</span>`
                                : `<button type="button" class="comp-roadmap-step" data-roadmap-target="${esc(r.id || '')}"><span class="comp-roadmap-num">${esc(r.step || (idx + 1))}</span><span class="comp-roadmap-text">${esc(r.label)}</span></button>`}
                            ${idx < roadmap.length - 1 ? '<span class="comp-roadmap-arrow" aria-hidden="true">→</span>' : ''}
                        `).join('')}
                    </div>
                </nav>
            ` : ''}

            <!-- 2. Görsel Bilgi Kartları (info_cards) + Hibrit Görseller -->
            <div class="${forPrint ? 'study-print-sections' : 'comp-sections-stack'}">
                ${sections.map(sec => {
                    const infoCards = Array.isArray(sec.info_cards) ? sec.info_cards : [];
                    const paragraphs = Array.isArray(sec.paragraphs) ? sec.paragraphs : [];
                    return `
                    <section class="${forPrint ? 'study-print-section' : 'comp-section-block'}" id="${esc(sec.id || '')}">
                        <h3 class="${forPrint ? 'study-print-sec-heading' : 'comp-section-heading'}">${esc(sec.heading)}</h3>
                        ${sec.lead ? `<p class="${forPrint ? 'study-print-sec-lead' : 'comp-section-lead'}">${esc(sec.lead)}</p>` : ''}
                        ${infoCards.length > 0 ? `
                            <div class="${forPrint ? 'study-print-info-cards' : 'comp-info-cards-grid'}">
                                ${infoCards.map(ic => `
                                    <div class="${forPrint ? 'study-print-info-card' : 'comp-info-card'}">
                                        <div class="comp-info-card-head">
                                            ${ic.badge ? `<span class="comp-info-badge">${esc(ic.badge)}</span>` : ''}
                                            <h4>${esc(ic.title || '')}</h4>
                                        </div>
                                        <p>${esc(ic.text || '')}</p>
                                    </div>
                                `).join('')}
                            </div>
                        ` : (paragraphs.length > 0 ? `
                            <div class="${forPrint ? 'study-print-sec-body' : 'comp-section-paragraphs'}">
                                ${paragraphs.map(p => `<p>${esc(p)}</p>`).join('')}
                            </div>
                        ` : '')}
                        ${sec.table ? cardTableHtml(sec.table) : ''}
                        <div class="${forPrint ? 'study-print-visuals' : 'comp-section-visuals'}">
                            ${sec.featured_illustration ? renderComprehensiveVisualBlock(sec.featured_illustration, { forPrint }) : ''}
                            ${sec.visual ? renderComprehensiveVisualBlock(sec.visual, { forPrint }) : ''}
                            ${sec.secondary_illustration ? renderComprehensiveVisualBlock(sec.secondary_illustration, { forPrint }) : ''}
                        </div>
                    </section>
                `;
                }).join('')}
            </div>

            <!-- 3. Karşılaştırma Tabloları -->
            ${tables.length > 0 ? `
                <section class="${forPrint ? 'study-print-tables' : 'comp-block comp-tables-block'}">
                    <h3 class="${forPrint ? 'study-print-block-title' : 'comp-block-title'}"><i class="fas fa-table"></i> Karşılaştırma Tabloları</h3>
                    ${tables.map(tbl => `
                        <div class="${forPrint ? 'study-print-table-wrap' : 'comp-table-card'}">
                            ${tbl.title ? `<h4 class="${forPrint ? 'study-print-table-title' : 'comp-table-title'}">${esc(tbl.title)}</h4>` : ''}
                            <div class="comp-table-scroll">
                                <table class="${forPrint ? 'study-print-table' : 'comp-table'}">
                                    <thead>
                                        <tr>${(tbl.headers || []).map(h => `<th>${esc(h)}</th>`).join('')}</tr>
                                    </thead>
                                    <tbody>
                                        ${(tbl.rows || []).map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    `).join('')}
                </section>
            ` : ''}

            <!-- 4. Günlük Yaşamdan Örnekler -->
            ${examples.length > 0 ? `
                <section class="${forPrint ? 'study-print-examples' : 'comp-block comp-examples-block'}">
                    <h3 class="${forPrint ? 'study-print-block-title' : 'comp-block-title'}"><i class="fas fa-lightbulb"></i> Günlük Yaşamdan Örnekler</h3>
                    <div class="${forPrint ? 'study-print-examples-grid' : 'comp-examples-grid'}">
                        ${examples.map(ex => `
                            <div class="${forPrint ? 'study-print-example-card' : 'comp-example-card'}">
                                <h4>${esc(ex.title)}</h4>
                                <p>${esc(ex.description)}</p>
                            </div>
                        `).join('')}
                    </div>
                </section>
            ` : ''}

            <!-- 5. Yazılıda Dikkat! -->
            ${watchouts.length > 0 ? `
                <section class="${forPrint ? 'study-print-watchouts' : 'comp-block comp-watchouts-block'}">
                    <h3 class="${forPrint ? 'study-print-block-title' : 'comp-block-title'}"><i class="fas fa-exclamation-triangle"></i> ${outcome.outcome_id === 'FB.7.1.2' ? 'Modeli Geliştirirken Dikkat' : 'Yazılıda Dikkat!'}</h3>
                    <div class="${forPrint ? 'study-print-watchouts-list' : 'comp-watchouts-list'}">
                        ${watchouts.map(w => `
                            <div class="${forPrint ? 'study-print-watchout' : 'comp-watchout-item'}">
                                <div class="comp-watchout-trap">
                                    <span class="comp-watchout-label trap">Yanlış Bilinen</span>
                                    <p>${esc(w.trap)}</p>
                                </div>
                                <div class="comp-watchout-arrow" aria-hidden="true">→</div>
                                <div class="comp-watchout-truth">
                                    <span class="comp-watchout-label truth">Doğrusu</span>
                                    <p>${esc(w.truth)}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </section>
            ` : ''}

            <!-- 6. Kendini Hızlı Kontrol Et + Sanal Laboratuvar Köprüsü -->
            ${renderStudyChecks(quickChecks, forPrint)}

            ${labBridge && !forPrint ? `
                <section class="comp-lab-bridge" ${labRoadmapId ? `id="${esc(labRoadmapId)}"` : ''} data-lab-exp="${esc(labBridge.exp_id)}">
                    <div class="comp-lab-bridge-info">
                        <span class="comp-lab-bridge-tag"><i class="fas fa-flask"></i> Sanal Laboratuvar Köprüsü</span>
                        <h4>${esc(labBridge.title)}</h4>
                        <p>${esc(labBridge.description)}</p>
                    </div>
                    <a href="#lab-view/exp/${esc(labBridge.exp_id)}" class="exam-btn-primary comp-lab-bridge-btn" data-lab-exp="${esc(labBridge.exp_id)}">
                        <i class="fas fa-play-circle"></i> <span>${esc(labBridge.cta_label || `Deney ${labBridge.exp_id} Aç`)}</span>
                    </a>
                </section>
            ` : ''}
        </div>
    `;
}

function syncStudyToolbarControls() {
    const focus = focusedStudyContext(state.focusedStudy);
    const canDeep = focus ? !!focus.deep && focus.index >= 0 : hasComprehensiveStudy();
    const switchEl = $('study-depth-switch');
    const btnQuick = $('btn-study-mode-quick');
    const btnDeep = $('btn-study-mode-deep');
    const btnPdf = $('btn-study-pdf-download');

    if (!focus && !canDeep && state.studyDepth === 'deep') {
        state.studyDepth = 'quick';
    }
    const isDeep = canDeep && state.studyDepth === 'deep';

    if (switchEl) {
        switchEl.classList.toggle('is-hidden', !canDeep);
        switchEl.style.display = canDeep ? 'inline-flex' : 'none';
    }
    if (btnQuick) {
        btnQuick.classList.toggle('active', !isDeep);
        btnQuick.setAttribute('aria-selected', String(!isDeep));
        btnQuick.onclick = () => setStudyDepth('quick');
    }
    if (btnDeep) {
        btnDeep.classList.toggle('active', isDeep);
        btnDeep.setAttribute('aria-selected', String(isDeep));
        btnDeep.onclick = () => setStudyDepth('deep');
    }
    if (btnPdf) {
        btnPdf.onclick = () => openStudyPrintPreview(btnPdf);
    }
}

function renderComprehensiveStudy(focus = null) {
    const outcomes = focus ? [focus.deep] : getActiveComprehensiveOutcomes();
    if (!outcomes.length) {
        state.studyDepth = 'quick';
        renderStudy(state.studyCardIdx || 0);
        return;
    }

    const activeScenario = getActiveScenario();
    const scNum = getActiveScenarioNumber();
    let activeIdx = outcomes.findIndex(o => o.outcome_id === state.deepOutcomeId);
    if (activeIdx === -1) {
        activeIdx = 0;
        state.deepOutcomeId = outcomes[0].outcome_id;
    }
    const activeOutcome = outcomes[activeIdx];
    if (!focus && state.studyMode === 'free' && !state.studyOnlyContext) recordDeepStudy(activeOutcome.outcome_id);
    saveState();

    // Üst araç çubuğu bağlantıları
    const btnBackChoice = $('btn-study-back-choice');
    if (btnBackChoice) {
        btnBackChoice.innerHTML = '<i class="fas fa-arrow-left"></i> <span>Çalışma Seçimi</span>';
        btnBackChoice.setAttribute('title', 'Çalışma seçimine geri dön');
        btnBackChoice.onclick = () => {
            state.studyMode = 'free';
            state.returnToSummary = false;
            saveState();
            backStep('choice');
        };
    }
    const btnTogglePlan = $('btn-study-toggle-plan');
    if (btnTogglePlan) btnTogglePlan.onclick = () => toggleStudyPlan();

    const btnJumpPractice = $('btn-study-jump-practice');
    if (btnJumpPractice) {
        btnJumpPractice.onclick = async () => {
            const activeRev = getActiveContentRevision();
            if (loadedRevision !== activeRev) {
                const ok = await loadData(activeRev);
                if (!ok) return;
            }
            setupPracticeNewMode = true;
            goToStep('practice');
        };
    }

    const btnFullscreen = $('btn-study-fullscreen');
    if (btnFullscreen) {
        btnFullscreen.onclick = () => toggleStudyFullscreen();
    }

    const returnSummaryBox = $('study-return-to-summary-box');
    if (returnSummaryBox) returnSummaryBox.style.display = 'none';

    const studyView = $('exam-view-study');
    const sceneEl = $('scene-yazili');
    if (studyView) studyView.classList.add('comprehensive-active');
    if (sceneEl) sceneEl.classList.add('comprehensive-study-mode');

    // Sol Öğrenme Çıktısı Menüsü + Mobil/Tablet Yapışkan Seçici
    const cardnav = $('exam-cardnav');
    if (cardnav) {
        cardnav.innerHTML = focus ? '' : `
            <div class="study-plan-header comp-nav-header">
                <h4><i class="fas fa-book-open"></i> Kapsamlı Hazırlık</h4>
                <span class="study-plan-badge">S${scNum} · ${outcomes.length} Öğrenme Çıktısı</span>
            </div>

            <div class="comp-mobile-sticky-picker">
                <label class="exam-cardnav-label" for="comp-outcome-select"><i class="fas fa-compass"></i> Öğrenme Çıktısı Seç (Senaryo ${scNum}):</label>
                <select id="comp-outcome-select" class="exam-select">
                    ${outcomes.map(o => `<option value="${esc(o.outcome_id)}" ${o.outcome_id === activeOutcome.outcome_id ? 'selected' : ''}>${esc(o.outcome_id)} · ${esc(o.short_title || o.title)}</option>`).join('')}
                </select>
                <div class="comp-mobile-pills" role="tablist" aria-label="Öğrenme Çıktısı Hızlı Geçiş">
                    ${outcomes.map(o => `
                        <button type="button" class="comp-mobile-pill ${o.outcome_id === activeOutcome.outcome_id ? 'active' : ''}" data-comp-outcome="${esc(o.outcome_id)}" aria-selected="${o.outcome_id === activeOutcome.outcome_id}">
                            ${esc(o.outcome_id)}
                        </button>
                    `).join('')}
                </div>
            </div>

            <div class="comp-outcome-nav-list">
                ${outcomes.map((o, idx) => {
                    const isCurrent = o.outcome_id === activeOutcome.outcome_id;
                    return `
                        <button type="button" class="comp-outcome-nav-btn ${isCurrent ? 'active' : ''}" data-comp-outcome="${esc(o.outcome_id)}" aria-current="${isCurrent ? 'page' : 'false'}">
                            <div class="comp-nav-top">
                                <span class="study-outcome-tag">${esc(o.outcome_id)}</span>
                                ${o.estimated_minutes ? `<span class="comp-nav-min">~${esc(o.estimated_minutes)} dk</span>` : ''}
                            </div>
                            <strong class="comp-nav-title">${idx + 1}. ${esc(o.short_title || o.title)}</strong>
                            ${o.unit_title ? `<span class="comp-nav-unit">${esc(o.unit_title)}</span>` : ''}
                        </button>
                    `;
                }).join('')}
            </div>
        `;

        const sel = $('comp-outcome-select');
        if (sel) {
            sel.onchange = e => {
                state.deepOutcomeId = e.target.value;
                renderComprehensiveStudy();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            };
        }

        cardnav.querySelectorAll('[data-comp-outcome]').forEach(btn => {
            btn.onclick = () => {
                state.deepOutcomeId = btn.dataset.compOutcome;
                renderComprehensiveStudy();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            };
        });
    }

    // Sağ Dijital Ders Rehberi Okuma Alanı
    const cardPanel = $('exam-card-article');
    if (cardPanel) {
        cardPanel.classList.remove('wide-table');
        cardPanel.classList.add('comprehensive-mode');
        const isFirst = activeIdx === 0;
        const isLast = activeIdx === outcomes.length - 1;

        cardPanel.innerHTML = `
            <div class="comp-reading-container">
                ${focus ? '' : `<div class="comp-scenario-banner">
                    <span><i class="fas fa-layer-group"></i> ${esc(getActiveGrade())}. Sınıf · ${esc(examScopeLabel())} · <strong>${esc(formatScenarioTitle(activeScenario))}</strong> · Öğrenme Çıktısı ${activeIdx + 1} / ${outcomes.length}</span>
                </div>`}
                ${renderComprehensiveOutcomeHtml(activeOutcome, { forPrint: false })}
                ${focus ? '' : `<div class="exam-next-bar comp-bottom-nav">
                    <button id="comp-outcome-prev" type="button" class="exam-btn-secondary" ${isFirst ? 'disabled' : ''}>
                        <i class="fas fa-chevron-left"></i> <span>Önceki Öğrenme Çıktısı</span>
                    </button>
                    <button id="comp-outcome-next" type="button" class="exam-btn-primary">
                        ${isLast
                            ? '<span>Yazılı Provasına Geç</span> <i class="fas fa-arrow-right"></i>'
                            : '<span>Sonraki Öğrenme Çıktısı</span> <i class="fas fa-chevron-right"></i>'}
                    </button>
                </div>`}
            </div>
        `;

        const prevBtn = $('comp-outcome-prev');
        const nextBtn = $('comp-outcome-next');
        if (prevBtn && !isFirst) {
            prevBtn.onclick = () => {
                state.deepOutcomeId = outcomes[activeIdx - 1].outcome_id;
                renderComprehensiveStudy();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            };
        }
        if (nextBtn) {
            nextBtn.onclick = () => {
                if (isLast) {
                    setupPracticeNewMode = true;
                    goToStep('practice');
                } else {
                    state.deepOutcomeId = outcomes[activeIdx + 1].outcome_id;
                    renderComprehensiveStudy();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            };
        }

        // Yol haritası adımlarına tıklanınca ilgili alt bölüme veya deney köprüsüne yumuşak kaydır
        cardPanel.querySelectorAll('.comp-roadmap-step[data-roadmap-target]').forEach(stepBtn => {
            stepBtn.addEventListener('click', () => {
                const targetId = stepBtn.dataset.roadmapTarget;
                if (!targetId) return;
                const targetEl = document.getElementById(targetId);
                if (targetEl && typeof targetEl.scrollIntoView === 'function') {
                    if (activeOutcome.outcome_id.startsWith('FB.7.1.')) {
                        const nav = document.getElementById('exam-cardnav');
                        const style = nav && getComputedStyle(nav);
                        const box = nav?.getBoundingClientRect();
                        const target = targetEl.getBoundingClientRect();
                        const overlaps = style?.position === 'sticky' && box.left < target.right && box.right > target.left;
                        targetEl.style.scrollMarginTop = overlaps
                            ? (box.height + (parseFloat(style.top) || 0) + 12) + 'px' : '';
                    }
                    targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });

        // Sanal Laboratuvar Köprüsü tıklaması: tam ekrandan çıkıp doğrudan ilgili deneye geç
        cardPanel.querySelectorAll('.comp-lab-bridge-btn').forEach(link => {
            link.addEventListener('click', (e) => {
                const expId = link.dataset.labExp;
                if (!expId) return;
                e.preventDefault();
                exitStudyFullscreen();
                window.location.hash = `#lab-view/exp/${expId}`;
            });
        });
    }

    applyStudyPlanState();
}


function resolveCompactQuickOverride(oid, oMeta, cards) {
    const compOutcome = (DATA?.comprehensiveV3?.outcomes || []).find(o => o.outcome_id === oid);
    const raw = DATA?.quickSummaries?.[oid]
        || DATA?.comprehensiveV3?.quickSummaries?.[oid]
        || DATA?.comprehensiveV3?.quick_summaries?.[oid]
        || compOutcome?.quick_summary
        || oMeta?.quick_summary
        || cards[0]?.quick_summary
        || null;
    if (!raw || typeof raw !== 'object') return null;
    const bullets = Array.isArray(raw.bullets) ? raw.bullets.filter(Boolean).map(String) : [];
    if (!bullets.length) return null;
    const visuals = Array.isArray(raw.visuals)
        ? raw.visuals.filter(v => v && v.asset).map(v => ({
            ...v,
            assetBase: v.assetBase || cards[0]?.assetBase || ASSET_BASE
        }))
        : [];
    return {
        outcome_id: oid,
        title: raw.title || oMeta?.short_title || oMeta?.title || oid,
        subtitle: raw.subtitle || (oMeta?.title && oMeta?.short_title ? oMeta.title : ''),
        bullets,
        visuals,
        tables: Array.isArray(raw.tables) ? raw.tables : [],
        takeaway: raw.takeaway || '',
        watchout: raw.watchout || '',
        cardIds: cards.map(c => c.id),
        firstCard: cards[0] || null,
        fromCompactSchema: true
    };
}

function buildCompactQuickItems(cards, allOutcomes = []) {
    const grouped = new Map();
    for (const c of cards) {
        if (!grouped.has(c.outcome_id)) grouped.set(c.outcome_id, []);
        grouped.get(c.outcome_id).push(c);
    }
    const items = [];
    for (const [oid, groupCards] of grouped.entries()) {
        const oMeta = allOutcomes.find(o => o.id === oid || o.outcome_id === oid);
        const override = resolveCompactQuickOverride(oid, oMeta, groupCards);
        if (override) {
            items.push(override);
            continue;
        }
        const bullets = [];
        const seenBullet = new Set();
        const visuals = [];
        const seenAsset = new Set();
        const tables = [];
        let takeaway = '';
        let watchout = '';
        for (const c of groupCards) {
            const candidateLines = [];
            if (c.takeaway) candidateLines.push(String(c.takeaway).trim());
            else if (Array.isArray(c.body) && c.body.length) candidateLines.push(String(c.body[0]).trim());
            else if (c.lead) candidateLines.push(String(c.lead).trim());
            else if (Array.isArray(c.topics) && c.topics.length) candidateLines.push(String(c.topics[0]).trim());
            for (const line of candidateLines) {
                if (line && !seenBullet.has(line)) {
                    seenBullet.add(line);
                    bullets.push(line);
                }
            }
            if (c.visual?.asset && !seenAsset.has(c.visual.asset)) {
                seenAsset.add(c.visual.asset);
                visuals.push({ ...c.visual, assetBase: c.assetBase || ASSET_BASE });
            }
            if (c.table) tables.push(c.table);
            if (!watchout && (c.watchout || c.misconception)) watchout = c.watchout || c.misconception;
        }
        if (bullets.length > 1) takeaway = '';
        items.push({
            outcome_id: oid,
            title: oMeta?.short_title || oMeta?.title || oid,
            subtitle: oMeta?.title && oMeta?.short_title ? oMeta.title : '',
            bullets,
            visuals,
            tables,
            takeaway,
            watchout,
            cardIds: groupCards.map(c => c.id),
            firstCard: groupCards[0] || null,
            fromCompactSchema: false
        });
    }
    return items;
}

let activeStudyPdfContext = null;

async function generateStudyPdfBlob(ctx) {
    const pdfMake = await loadPdfMake();
    const { grade, termLabel, scopeHeading, scopeHeaderLine, modeLabel, isDeep, quickItems, deepOutcomes } = ctx;
    let logoObj = null;
    try { logoObj = await imageToDataUrl('fenupx-logo.png', 72, 72); } catch (_) {}

    const TEAL = '#0d9488';
    const NAVY = '#0f2942';
    const ORANGE = '#f97316';
    const SLATE = '#000000';
    const PALE_TEAL = '#e6f4f4';

    const pad2 = n => String(n).padStart(2, '0');
    const pdfSafe = (s) => String(s ?? '')
        .replace(/→/g, '->')
        .replace(/←/g, '<-')
        .replace(/↔/g, '<->')
        .replace(/≈/g, '~')
        .replace(/₁/g, '1')
        .replace(/₂/g, '2')
        .replace(/₃/g, '3').replace(/⊃/g, '>').replace(/⊂/g, '<').replace(/₂/g, '2');
    // Explicitly emphasize curriculum concept names at sentence starts or labels.
    // Ordinary prose and question/answer text are not arbitrarily bolded.
    const studyConcepts = [
        'Kan ve organ bağışı','Küçük kan dolaşımı','Büyük kan dolaşımı','Küçük dolaşım','Büyük dolaşım',
        'Çekim potansiyel enerjisi','Esneklik potansiyel enerjisi','Kinetik enerji','Potansiyel enerji','Enerji dönüşümü',
        'Hücre zarı','Hücre duvarı','Sitoplazma','Çekirdek','Mitokondri','Kloroplast','Ribozom','Lizozom','Koful','Golgi aygıtı','Endoplazmik retikulum',
        'Fiziksel sindirim','Kimyasal sindirim','Sürat','Hız','Alınan yol','Yer değiştirme','Kütle','Ağırlık','Hacim','Kuvvet','Dinamometre','Sürtünme kuvveti',
        'Dengelenmiş kuvvetler','Dengelenmemiş kuvvetler','Bileşke kuvvet','Sürtünme','Eşeyli üreme','Eşeysiz üreme','Yenilenmeyle üreme','Yenilenme ile üreme','Bölünme','Tomurcuklanma','Vejetatif üreme',
        'Tozlaşma','Döllenme','Çimlenme','Büyüme','Gelişme','Çiçek sapı','Çanak yaprak','Taç yaprak','Başçık','Sapçık','Tepecik','Dişicik borusu','Yumurtalık',
        'Bağımsız değişken','Bağımlı değişken','Kontrol edilen değişkenler','Hipotez','Duyu organları','Merkezî sinir sistemi','Sinir sistemi','Beyincik','Omurilik','Omurilik soğanı',
        'Beyin','İç salgı bezleri','Hormon','Ergenlik','Düzgün yansıma','Dağınık yansıma','Gelme açısı','Yansıma açısı','Düz ayna','Çukur ayna','Tümsek ayna',
        'Uzay sondası','Uzay roketi','Uzay mekiği','Uzay istasyonu','Uzay teleskobu','Yapay uydu','Teleskop','Gözlemevi','Işık kirliliği','Uzay kirliliği','Işık yılı',
        'Bulutsu','Önyıldız','Kırmızı süperdev','Kırmızı dev','Beyaz cüce','Süpernova','Nötron yıldızı','Kara delik','Takımyıldız','Galaksi','Evren',
        'Sindirim','Emilim','Villuslar','Villus','Karaciğer','Pankreas','Dolaşım sistemi','Atardamar','Toplardamar','Kılcal damar','Kalp','Plazma','Alyuvarlar','Akyuvarlar','Kan pulcukları','Nabız','Kan bağışı','Organ bağışı',
        'Solunum sistemi','Alveoller','Diyafram','Böbrek','Üreter','Mesane','Üretra','Güneş tutulması','Ay tutulması','Meteor','Meteorit',
        'İlke','Deney','Günlük örnekler','Normal ve açılar','Örnek kayıt','Kontrol','Kullanım','Ayna türlerini karşılaştır','Uzaklığa göre gözlem'
    ].sort((a,b) => b.length - a.length);
    const conceptMatcher = new RegExp('(^|[.!?]\\s+)(' + studyConcepts.join('|') + ')(?=[\\s,:;.]|$)', 'giu');
    const studyText = value => {
        const text = pdfSafe(value);
        const pieces = []; let last = 0;
        for (const m of text.matchAll(conceptMatcher)) {
            const start = m.index + m[1].length;
            if (start > last) pieces.push({ text: text.slice(last, start) });
            pieces.push({ text: m[2], bold: true });
            last = start + m[2].length;
        }
        if (!pieces.length) return text;
        if (last < text.length) pieces.push({ text: text.slice(last) });
        return pieces;
    };
    const sanitizePdfTree = (node) => {
        if (typeof node === 'string') return pdfSafe(node);
        if (Array.isArray(node)) return node.map(sanitizePdfTree);
        if (node && typeof node === 'object') {
            const out = {};
            for (const [k, v] of Object.entries(node)) {
                out[k] = (k === 'image' || k === 'dataUrl') ? v : sanitizePdfTree(v);
            }
            return out;
        }
        return node;
    };

    // Preload all unique visuals cleanly (contain / natural aspect ratio)
    const imgCache = new Map();
    async function loadVisual(asset, base, maxW = 460, maxH = 220) {
        if (!asset) return null;
        const src = appendAssetVersion((base || ASSET_BASE) + asset);
        if (imgCache.has(src)) return imgCache.get(src);
        try {
            const loaded = await imageToDataUrl(src, maxW, maxH);
            imgCache.set(src, loaded);
            return loaded;
        } catch (_) {
            imgCache.set(src, null);
            return null;
        }
    }

    const coverOutcomes = isDeep
        ? deepOutcomes.map(o => o.short_title || o.title || o.outcome_id)
        : quickItems.map(it => it.title || it.outcome_id);

    const content = [];

    // --- PAGE 1: WHITE COVER (matching approved design sample) ---
    content.push({
        canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1.2, lineColor: TEAL }],
        margin: [0, 0, 0, 34]
    });
    content.push({ text: 'FEN BİLİMLERİ', alignment: 'center', fontSize: 19, bold: true, color: NAVY, margin: [0, 0, 0, 10] });
    content.push({
        columns: [
            { width: '*', text: '' },
            {
                width: 'auto',
                table: {
                    widths: ['auto'],
                    body: [[{ text: `${grade}. SINIF`, fontSize: 12, bold: true, color: NAVY, margin: [22, 4, 22, 4] }]]
                },
                layout: {
                    hLineWidth: () => 1.2, vLineWidth: () => 1.2,
                    hLineColor: () => TEAL, vLineColor: () => TEAL
                }
            },
            { width: '*', text: '' }
        ],
        margin: [0, 0, 0, 22]
    });
    content.push({ text: termLabel.toUpperCase(), alignment: 'center', fontSize: 22, bold: true, color: NAVY, margin: [0, 0, 0, 6] });
    content.push({ text: scopeHeading.toUpperCase(), alignment: 'center', fontSize: 20, bold: true, color: NAVY, margin: [0, 0, 0, 16] });
    content.push({
        table: {
            widths: ['*'],
            body: [[{ text: modeLabel.toUpperCase(), alignment: 'center', fontSize: 17, bold: true, color: NAVY, fillColor: PALE_TEAL, margin: [0, 10, 0, 10] }]]
        },
        layout: 'noBorders',
        margin: [28, 0, 28, 16]
    });
    content.push({
        text: isDeep ? 'Öğrenme çıktısına göre kapsamlı konu anlatımı' : 'Öğrenme çıktısına göre kısa konu özeti',
        alignment: 'center', fontSize: 11, color: SLATE, margin: [0, 0, 0, 20]
    });
    content.push({
        ul: coverOutcomes.map(t => ({ text: t, fontSize: 11.5, bold: true, color: NAVY, margin: [0, 3, 0, 3] })),
        markerColor: TEAL,
        margin: [85, 0, 60, 28]
    });
    content.push({
        canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1, lineColor: TEAL }],
        margin: [0, 40, 0, 18]
    });
    const brandCols = [];
    if (logoObj?.dataUrl) {
        brandCols.push({ image: logoObj.dataUrl, width: 34, height: 34, margin: [0, 0, 8, 0] });
    }
    brandCols.push({
        text: [{ text: 'FenUp ', bold: true, fontSize: 20, color: NAVY }, { text: 'X', bold: true, fontSize: 20, color: ORANGE }],
        margin: [0, 5, 0, 0]
    });
    content.push({
        columns: [
            { width: '*', text: '' },
            { width: 'auto', columns: brandCols },
            { width: '*', text: '' }
        ],
        margin: [0, 0, 0, 6]
    });
    content.push({ text: 'Bilime seviye atlat!', alignment: 'center', fontSize: 11, color: SLATE, pageBreak: 'after' });

    // --- PAGES 2+: CONTENT PAGES ---
    if (!isDeep) {
        const isG5Compact = String(grade) === '5';
        for (let idx = 0; idx < quickItems.length; idx++) {
            const item = quickItems[idx];
            const sectionStack = [];
            sectionStack.push({ text: item.outcome_id, fontSize: isG5Compact ? 8.5 : 9, bold: true, color: '#0f766e', margin: [0, 0, 0, 1] });
            sectionStack.push({ text: item.title, fontSize: isG5Compact ? 12.5 : 14, bold: true, color: NAVY, margin: [0, 0, 0, isG5Compact ? 4 : 6] });
            if (item.bullets.length) {
                sectionStack.push({
                    ul: item.bullets.map(b => ({ text: studyText(b), fontSize: isG5Compact ? 9.2 : 9.8, color: '#000000', lineHeight: isG5Compact ? 1.24 : 1.32, margin: [0, isG5Compact ? 1.2 : 2, 0, isG5Compact ? 1.2 : 2] })),
                    markerColor: TEAL,
                    margin: [0, 0, 0, isG5Compact ? 4 : 6]
                });
            }
            for (const tbl of (item.tables || [])) {
                const headers = tbl.headers || tbl.columns || [];
                const rows = tbl.rows || [];
                if (headers.length && rows.length) {
                    sectionStack.push({
                        table: {
                            headerRows: 1,
                            widths: headers.map(() => '*'),
                            body: [
                                headers.map(h => ({ text: String(h), bold: true, fontSize: 8.5, fillColor: PALE_TEAL, color: NAVY })),
                                ...rows.map(row => row.map(cell => ({ text: String(cell), fontSize: 8.5, color: '#000000' })))
                            ]
                        },
                        layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1' },
                        margin: [0, 4, 0, 6]
                    });
                }
            }
            const loadedVis = [];
            for (const v of (item.visuals || []).slice(0, 3)) {
                if (v.print_alt_pending && !v.print_asset) continue;
                const img = await loadVisual(v.print_asset || v.asset, v.assetBase, isG5Compact ? 340 : 440, isG5Compact ? 132 : 195);
                if (img?.dataUrl) loadedVis.push({ img, caption: v.caption || v.short_title || '', quickLabels: Array.isArray(v.quick_labels) ? v.quick_labels : (Array.isArray(v.caption_tags) ? v.caption_tags : []) });
            }
            if (loadedVis.length === 1) {
                const { img, caption, quickLabels } = loadedVis[0];
                sectionStack.push({
                    stack: [
                        isG5Compact
                            ? { image: img.dataUrl, fit: [300, 128], alignment: 'center' }
                            : { image: img.dataUrl, width: Math.min(img.width || 320, 340), alignment: 'center' },
                        ...(caption ? [{ text: pdfSafe(caption), fontSize: 8.1, bold: true, color: NAVY, alignment: 'center', margin: [0, 2, 0, 1] }] : []),
                        ...(quickLabels && quickLabels.length ? [{ text: pdfSafe(quickLabels.join('  |  ')), fontSize: 7.6, color: '#000000', alignment: 'center', margin: [0, 1, 0, 0] }] : [])
                    ],
                    unbreakable: true,
                    margin: [0, isG5Compact ? 2 : 4, 0, isG5Compact ? 4 : 6]
                });
            } else if (loadedVis.length >= 2) {
                const colMaxW = Math.floor(470 / loadedVis.length);
                sectionStack.push({
                    columns: loadedVis.map(({ img, caption, quickLabels }) => ({
                        width: '*',
                        stack: [
                            { image: img.dataUrl, fit: [colMaxW, isG5Compact ? 115 : 130], alignment: 'center' },
                            ...(caption ? [{ text: pdfSafe(caption), fontSize: 8, bold: true, color: NAVY, alignment: 'center', margin: [0, 3, 0, 1] }] : []),
                            ...(quickLabels && quickLabels.length ? [{ text: pdfSafe(quickLabels.join(' · ')), fontSize: 7.4, color: '#000000', alignment: 'center', margin: [0, 1, 0, 0] }] : [])
                        ]
                    })),
                    columnGap: 10,
                    unbreakable: true,
                    margin: [0, 4, 0, 6]
                });
            }
            if (item.watchout) {
                sectionStack.push({
                    text: [{ text: 'Karıştırma: ', bold: true, color: '#b45309' }, { text: item.watchout, color: '#000000' }],
                    fontSize: 9, margin: [0, 2, 0, 6]
                });
            }
            if (idx < quickItems.length - 1) {
                sectionStack.push({
                    canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.6, lineColor: '#cbd5e1' }],
                    margin: [0, isG5Compact ? 2 : 4, 0, isG5Compact ? 6 : 10]
                });
            }
            content.push({ stack: sectionStack, unbreakable: true, margin: [0, 0, 0, isG5Compact ? 2 : 4] });
        }
    } else {
        for (let idx = 0; idx < deepOutcomes.length; idx++) {
            const o = deepOutcomes[idx];
            if (idx > 0) {
                content.push({
                    canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1, lineColor: '#cbd5e1' }],
                    margin: [0, 10, 0, 8]
                });
            }
            content.push({
                stack: [
                    { text: o.outcome_id, fontSize: 9, bold: true, color: '#0f766e', margin: [0, 0, 0, 2] },
                    { text: o.short_title || o.title || o.outcome_id, fontSize: 14.5, bold: true, color: NAVY, margin: [0, 0, 0, 3] },
                    ...(o.hero_summary ? [{ text: studyText(o.hero_summary), fontSize: 9.5, color: '#000000', lineHeight: 1.28, margin: [0, 0, 0, 6] }] : [])
                ],
                unbreakable: true
            });
            for (const sec of (o.sections || [])) {
                const secStack = [];
                const bodyParagraphs = Array.isArray(sec.paragraphs) && sec.paragraphs.length ? sec.paragraphs : (sec.body || []);
                // Keep heading + lead + first paragraph together so headings never orphan at page bottom
                const headBlock = [];
                if (sec.heading || sec.title) {
                    headBlock.push({ text: pdfSafe(sec.heading || sec.title), fontSize: 11.5, bold: true, color: NAVY, margin: [0, 6, 0, 3] });
                }
                if (sec.lead) headBlock.push({ text: studyText(sec.lead), fontSize: 9.4, color: SLATE, margin: [0, 0, 0, 4] });
                if (bodyParagraphs.length) {
                    headBlock.push({ text: studyText(bodyParagraphs[0]), fontSize: 9.4, color: '#000000', lineHeight: 1.32, margin: [0, 2, 0, 2] });
                }
                if (headBlock.length) {
                    secStack.push({ stack: headBlock, unbreakable: true });
                }
                for (let pi = 1; pi < bodyParagraphs.length; pi++) {
                    secStack.push({ text: studyText(bodyParagraphs[pi]), fontSize: 9.4, color: '#000000', lineHeight: 1.32, margin: [0, 2, 0, 2] });
                }
                if (sec.table && Array.isArray(sec.table.headers) && Array.isArray(sec.table.rows) && sec.table.rows.length) {
                    const tblNode = {
                        table: {
                            headerRows: 1,
                            dontBreakRows: true,
                            keepWithHeaderRows: 1,
                            widths: sec.table.headers.map(() => '*'),
                            body: [
                                sec.table.headers.map(h => ({ text: pdfSafe(String(h)), bold: true, fontSize: 8.5, fillColor: PALE_TEAL, color: NAVY })),
                                ...sec.table.rows.map(row => row.map(cell => ({ text: pdfSafe(String(cell)), fontSize: 8.4, color: '#000000' })))
                            ]
                        },
                        layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1' },
                        margin: [0, 2, 0, 6]
                    };
                    const tblStack = [];
                    if (sec.table.caption) {
                        tblStack.push({ text: pdfSafe(sec.table.caption), fontSize: 8.6, bold: true, color: NAVY, margin: [0, 4, 0, 2] });
                    }
                    tblStack.push(tblNode);
                    secStack.push({ stack: tblStack, unbreakable: sec.table.rows.length <= 6 });
                }
                if (Array.isArray(sec.info_cards) && sec.info_cards.length) {
                    secStack.push({
                        ul: sec.info_cards.map(ic => ({
                            text: [{ text: (ic.title ? ic.title + ': ' : ''), bold: true, color: NAVY }, { text: ic.text || '', color: '#000000' }],
                            fontSize: 9.4, lineHeight: 1.3, margin: [0, 2, 0, 2]
                        })),
                        markerColor: TEAL,
                        margin: [0, 2, 0, 4]
                    });
                }
                const visAssets = [];
                if (sec.visual?.asset) {
                    if (!(sec.visual.print_alt_pending && !sec.visual.print_asset)) {
                        visAssets.push({ asset: sec.visual.print_asset || sec.visual.asset, assetBase: sec.visual.assetBase || ASSET_BASE, caption: sec.visual.caption || sec.visual.short_title || '', panelCaptions: Array.isArray(sec.visual.panel_captions) ? sec.visual.panel_captions : [], captionTags: Array.isArray(sec.visual.caption_tags) ? sec.visual.caption_tags : [] });
                    }
                } else if (Array.isArray(sec.visual?.items)) {
                    for (const it of sec.visual.items.slice(0, 3)) {
                        if (it?.asset && !(it.print_alt_pending && !it.print_asset)) {
                            visAssets.push({ asset: it.print_asset || it.asset, assetBase: it.assetBase || ASSET_BASE, caption: it.caption || '' });
                        }
                    }
                }
                if (sec.secondary_illustration?.asset && !(sec.secondary_illustration.print_alt_pending && !sec.secondary_illustration.print_asset) && !visAssets.some(v => v.asset === sec.secondary_illustration.asset)) {
                    visAssets.push({ asset: sec.secondary_illustration.print_asset || sec.secondary_illustration.asset, assetBase: sec.secondary_illustration.assetBase || ASSET_BASE, caption: sec.secondary_illustration.caption || '' });
                }
                const loaded = [];
                for (const va of visAssets) {
                    const img = await loadVisual(va.asset, va.assetBase || ASSET_BASE, 420, 190);
                    if (img?.dataUrl) loaded.push({ img, caption: va.caption, panelCaptions: va.panelCaptions || [], captionTags: va.captionTags || [] });
                }
                if (loaded.length === 1) {
                    const pCaps = loaded[0].panelCaptions || [];
                    const cTags = loaded[0].captionTags || [];
                    const labelBlocks = [];
                    if (pCaps.length) {
                        labelBlocks.push({
                            ul: pCaps.map(pc => ({
                                text: [{ text: pdfSafe((pc.title || '') + ': '), bold: true, color: NAVY }, { text: pdfSafe(pc.detail || ''), color: '#000000' }],
                                fontSize: 8, lineHeight: 1.25, margin: [0, 1, 0, 1]
                            })),
                            markerColor: TEAL,
                            margin: [12, 3, 12, 0]
                        });
                    } else if (cTags.length) {
                        labelBlocks.push({ text: pdfSafe(cTags.join('  ·  ')), fontSize: 8, color: '#000000', alignment: 'center', margin: [0, 2, 0, 0] });
                    }
                    secStack.push({
                        stack: [
                            { image: loaded[0].img.dataUrl, fit: [310, 155], alignment: 'center' },
                            ...(loaded[0].caption ? [{ text: pdfSafe(loaded[0].caption), fontSize: 8.2, bold: true, color: NAVY, alignment: 'center', margin: [0, 3, 0, 1] }] : []),
                            ...labelBlocks
                        ],
                        unbreakable: true,
                        margin: [0, 3, 0, 5]
                    });
                } else if (loaded.length >= 2) {
                    const cw = Math.floor(470 / loaded.length);
                    secStack.push({
                        columns: loaded.map(({ img, caption }) => ({
                            width: '*',
                            stack: [
                                { image: img.dataUrl, fit: [cw, 125], alignment: 'center' },
                                ...(caption ? [{ text: caption, fontSize: 8, color: SLATE, alignment: 'center', margin: [0, 3, 0, 0] }] : [])
                            ]
                        })),
                        columnGap: 10,
                        unbreakable: true,
                        margin: [0, 4, 0, 6]
                    });
                }
                content.push({ stack: secStack, margin: [0, 0, 0, 4] });
            }
            for (const tbl of (o.comparison_tables || [])) {
                const headers = tbl.headers || [];
                const rows = tbl.rows || [];
                if (headers.length && rows.length) {
                    content.push({
                        stack: [
                            ...(tbl.title ? [{ text: tbl.title, fontSize: 10, bold: true, color: NAVY, margin: [0, 4, 0, 3] }] : []),
                            {
                                table: {
                                    headerRows: 1,
                                    widths: headers.map(() => '*'),
                                    body: [
                                        headers.map(h => ({ text: String(h), bold: true, fontSize: 8.5, fillColor: PALE_TEAL, color: NAVY })),
                                        ...rows.map(row => row.map(cell => ({ text: String(cell), fontSize: 8.4, color: '#000000' })))
                                    ]
                                },
                                layout: { hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#cbd5e1', vLineColor: () => '#cbd5e1' }
                            }
                        ],
                        unbreakable: true,
                        margin: [0, 4, 0, 8]
                    });
                }
            }
            if (Array.isArray(o.exam_watchouts) && o.exam_watchouts.length) {
                content.push({
                    stack: [
                        { text: o.outcome_id === 'FB.7.1.2' ? 'Modeli Geliştirirken Dikkat' : 'Yazılıda Dikkat!', fontSize: 10, bold: true, color: '#b45309', margin: [0, 4, 0, 3] },
                        {
                            ul: o.exam_watchouts.map(w => ({
                                text: typeof w === 'string' ? w : `${w.trap || ''} → ${w.truth || ''}`,
                                fontSize: 9, color: '#000000', margin: [0, 1.5, 0, 1.5]
                            })),
                            markerColor: ORANGE
                        }
                    ],
                    unbreakable: true,
                    margin: [0, 2, 0, 8]
                });
            }
        }
    }

    const docDefinition = {
        pageSize: 'A4',
        pageOrientation: 'portrait',
        pageMargins: [40, 52, 40, 48],
        header: function(currentPage) {
            if (currentPage === 1) return null;
            return {
                stack: [
                    {
                        columns: [
                            { text: scopeHeaderLine.toUpperCase(), fontSize: 8.5, bold: true, color: '#0f766e', width: '*' },
                            { text: modeLabel.toUpperCase(), fontSize: 8.5, bold: true, color: NAVY, alignment: 'right', width: 'auto' }
                        ],
                        margin: [40, 18, 40, 5]
                    },
                    {
                        canvas: [{ type: 'line', x1: 40, y1: 0, x2: 555, y2: 0, lineWidth: 1, lineColor: TEAL }]
                    }
                ]
            };
        },
        footer: function(currentPage, pageCount) {
            const pageLabel = `${pad2(currentPage)} / ${pad2(pageCount)}`;
            if (currentPage === 1) {
                return { text: pageLabel, alignment: 'right', fontSize: 9, bold: true, color: '#0f766e', margin: [40, 14, 40, 0] };
            }
            const leftItems = [];
            if (logoObj?.dataUrl) leftItems.push({ image: logoObj.dataUrl, width: 18, height: 18, margin: [0, 0, 6, 0] });
            leftItems.push({
                text: [
                    { text: 'FenUp ', bold: true, fontSize: 10.5, color: NAVY },
                    { text: 'X', bold: true, fontSize: 10.5, color: ORANGE },
                    { text: '  |  Bilime seviye atlat!', fontSize: 9, color: SLATE }
                ],
                margin: [0, 2, 0, 0]
            });
            return {
                stack: [
                    { canvas: [{ type: 'line', x1: 40, y1: 0, x2: 555, y2: 0, lineWidth: 0.9, lineColor: TEAL }], margin: [0, 0, 0, 6] },
                    {
                        columns: [
                            { width: '*', columns: leftItems },
                            { width: 'auto', text: pageLabel, alignment: 'right', fontSize: 9, bold: true, color: '#0f766e', margin: [0, 2, 0, 0] }
                        ],
                        margin: [40, 0, 40, 0]
                    }
                ]
            };
        },
        content: sanitizePdfTree(content),
        defaultStyle: { font: 'Roboto' }
    };

    return new Promise((resolve, reject) => {
        try {
            const pdfDoc = pdfMake.createPdf(docDefinition);
            pdfDoc.getBlob(blob => blob ? resolve(blob) : reject(new Error('Çalışma PDF oluşturulamadı.')));
        } catch (err) {
            reject(err);
        }
    });
}

async function downloadStudyPdf(btn = null) {
    if (!activeStudyPdfContext) return;
    const context = activeStudyPdfContext;
    const owner = identity();
    const stillOpen = () => identityIs(owner) && activeStudyPdfContext === context &&
        document.getElementById('exam-print-preview-modal')?.classList.contains('study-print-mode');
    const orig = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>PDF Hazırlanıyor...</span>';
    }
    try {
        const blob = await generateStudyPdfBlob(context);
        if (!stillOpen()) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const modeSlug = activeStudyPdfContext.isDeep ? 'KapsamliHazirlik' : 'HizliTekrar';
        const scopeSlug = activeStudyPdfContext.scopeSlug;
        a.download = `FenUpX_${activeStudyPdfContext.grade}Sinif_${scopeSlug}_${modeSlug}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
        if (!stillOpen()) return;
        console.warn('Çalışma PDF oluşturulamadı:', err);
        alert("Doğrudan PDF indirilemedi; yazdırma penceresinden 'PDF Olarak Kaydet' seçeneğini kullanabilirsiniz.");
        window.print();
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    }
}

export function openStudyPrintPreview(triggerEl = null) {
    const printEl = $('exam-print-sheet');
    const modalEl = $('exam-print-preview-modal');
    if (!printEl || !modalEl) return;

    const grade = getActiveGrade();
    const scNum = getActiveScenarioNumber();
    const focus = focusedStudyContext(state.focusedStudy);
    const studyOnly = state.studyOnlyContext;
    const studyOnlyDoc = studyOnlyDocument(studyOnly?.outcome);
    const isDeep = studyOnlyDoc ? studyOnly.depth === 'deep' :
        focus ? focus.depth === 'deep' : hasComprehensiveStudy() && state.studyDepth === 'deep';
    const printScope = studyOnlyDoc ? `${examScopeLabel()} · ${studyOnlyDoc.outcome_id} · Ünite çalışması` :
        focus ? `${examScopeLabel()} · ${focus.outcome}` :
        `${examScopeLabel()} · Senaryo ${scNum}`;
    const modeLabel = isDeep ? 'Kapsamlı Hazırlık' : 'Hızlı Tekrar';

    lastPrintTriggerElement = triggerEl || $('btn-study-pdf-download');

    let bodyHtml = '';
    let outcomeCount = 0;

    let quickItems = [];
    let deepOutcomes = [];
    if (isDeep) {
        deepOutcomes = studyOnlyDoc ? [studyOnlyDoc] : focus ? [focus.deep] : getActiveComprehensiveOutcomes();
        outcomeCount = deepOutcomes.length;
        bodyHtml = deepOutcomes.map(o => renderComprehensiveOutcomeHtml(o, { forPrint: true })).join('');
    } else {
        const activeScenario = getActiveScenario();
        const activeOutcomeIds = new Set((activeScenario?.allocation || []).map(a => a.outcome_id));
        const isFullPoolGrade = ((loadedRevision === GRADE5_CONTENT_REVISION || grade === '5') && !DATA?.grade5StudyV8980Loaded) ||
            ((loadedRevision === GRADE6_CONTENT_REVISION || grade === '6') && !DATA?.grade6StudyRev93Loaded);
        const scenarioCards = studyOnlyDoc ? (DATA.allCards || []).filter(c => c.outcome_id === studyOnlyDoc.outcome_id) :
            CARDS.filter(c => focus ? c.outcome_id === focus.outcome :
                isFullPoolGrade || activeOutcomeIds.size === 0 || activeOutcomeIds.has(c.outcome_id));
        const allOutcomes = DATA?.allOutcomes || DATA?.outcomes || [];
        quickItems = buildCompactQuickItems(scenarioCards, allOutcomes);
        outcomeCount = quickItems.length;

        bodyHtml = quickItems.map(item => `
            <div class="study-print-outcome study-print-quick-group" data-outcome-id="${esc(item.outcome_id)}">
                <div class="study-print-hero">
                    <div class="study-print-hero-meta">
                        <span class="study-print-badge">${esc(item.outcome_id)}</span>
                    </div>
                    <h2 class="study-print-outcome-title">${esc(item.title)}</h2>
                    ${item.subtitle && !(DATA?.grade5StudyV8980Loaded && item.subtitle.trim() === item.title.trim()) ? `<p class="study-print-outcome-subtitle">${esc(item.subtitle)}</p>` : ''}
                </div>
                <div class="study-print-quick-cards">
                    <article class="study-print-card">
                        <ul class="study-print-topics">${item.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
                        ${(item.tables || []).map(t => `<div class="study-print-table-wrap">${cardTableHtml(t)}</div>`).join('')}
                        ${(item.visuals || []).filter(v => !(v.print_alt_pending && !v.print_asset)).map(v => {
                            const visualSrc = appendAssetVersion((v.assetBase || ASSET_BASE) + (v.print_asset || v.asset));
                            return `<figure class="study-print-figure">
                                <div class="study-print-img-wrap">
                                    <img src="${esc(visualSrc)}" alt="${esc(v.alt || item.title)}">
                                </div>
                                ${v.caption ? `<figcaption>${esc(v.caption)}</figcaption>` : ''}
                            </figure>`;
                        }).join('')}
                        ${item.watchout ? `<div class="study-print-misconception"><strong>Karıştırma:</strong> ${esc(item.watchout)}</div>` : ''}
                    </article>
                </div>
            </div>
        `).join('');
    }

    const singleOutcomeId = studyOnlyDoc ? studyOnlyDoc.outcome_id : (focus ? focus.outcome : '');
    const termLabel = examScopeLabel();
    const scopeHeading = singleOutcomeId ? singleOutcomeId : `${scNum}. Senaryo`;
    const scopeHeaderLine = `${grade}. Sınıf / ${termLabel} / ${scopeHeading}`;
    activeStudyPdfContext = {
        grade, termLabel, scopeHeading, scopeHeaderLine, modeLabel, isDeep,
        quickItems, deepOutcomes,
        scopeSlug: singleOutcomeId ? singleOutcomeId.replace(/\./g, '_') : `Senaryo${scNum}`
    };

    printEl.classList.remove('is-answers-mode', 'exam-print-v8');
    printEl.classList.add('study-print-mode');
    printEl.dataset.studyPrintMode = isDeep ? 'deep' : 'quick';
    printEl.dataset.studyPrintScope = singleOutcomeId ? 'outcome' : 'scenario';
    printEl.dataset.studyPrintScenario = String(scNum);

    printEl.innerHTML = `
        <div class="print-header study-print-header">
            <div class="print-brand-row">
                <img src="fenupx-logo.png" alt="FenUp X Logo" class="print-logo" width="44" height="44">
                <div class="print-title-group">
                    <h1 class="print-school-title">FenUp X · ${esc(grade)}. Sınıf · ${esc(printScope)} · ${esc(modeLabel)}</h1>
                    <h2 class="print-sub-title">Bilgi İstasyonu Çalışma Rehberi (${outcomeCount} Öğrenme Çıktısı)</h2>
                </div>
            </div>
        </div>
        <div class="study-print-body">
            ${bodyHtml}
        </div>
        <div class="print-sheet-footer">
            <span>fenupx.com · ${esc(grade)}. Sınıf · ${esc(printScope)} · ${esc(modeLabel)}</span>
        </div>
    `;

    // Modal başlığı ve butonlarını Bilgi İstasyonu PDF moduna uyarla
    modalEl.classList.add('study-print-mode');
    const titleEl = $('print-modal-title');
    if (titleEl) titleEl.innerHTML = `<i class="fas fa-file-pdf"></i> ${esc(modeLabel)} — PDF ve Yazdırma Önizlemesi`;
    const subTitleEl = $('print-modal-subtitle');
    if (subTitleEl) subTitleEl.textContent = `FenUp X · ${grade}. Sınıf · ${printScope} · ${outcomeCount} öğrenme çıktısı (A4 beyaz zemin).`;

    const modeSwitch = modalEl.querySelector('.print-preview-mode-switch');
    if (modeSwitch) modeSwitch.style.display = 'none';
    const btnDownloadPdf = $('btn-print-preview-download-pdf');
    if (btnDownloadPdf) {
        btnDownloadPdf.style.display = '';
        btnDownloadPdf.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            downloadStudyPdf(btnDownloadPdf);
        };
    }
    const btnSubmit = $('btn-print-preview-submit');
    if (btnSubmit) {
        btnSubmit.classList.remove('exam-btn-secondary');
        btnSubmit.classList.add('exam-btn-primary');
        btnSubmit.innerHTML = '<i class="fas fa-print"></i> <span>Yazdır / PDF Kaydet</span>';
        btnSubmit.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.print();
        };
    }
    const btnClose = $('btn-print-preview-close');
    if (btnClose) {
        btnClose.innerHTML = '<i class="fas fa-times"></i> <span>Kapat</span>';
        btnClose.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            closePrintPreview();
        };
    }

    modalEl.classList.remove('is-hidden');
    modalEl.classList.add('is-open', 'active');
    modalEl.style.display = 'flex';
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('exam-modal-open');

    modalEl.onclick = (e) => {
        if (e.target === modalEl) {
            e.preventDefault();
            closePrintPreview();
        }
    };

    setTimeout(() => {
        if (btnSubmit) btnSubmit.focus();
        else modalEl.focus();
    }, 50);
}

function renderStudyModeChooser() {
    const chooserEl = $('study-mode-chooser');
    const studyView = $('exam-view-study');
    const sceneEl = $('scene-yazili');
    const cardsLayout = studyView?.querySelector('.exam-cards-layout');
    if (!chooserEl) return false;

    const activeScenario = getActiveScenario();
    const scNum = getActiveScenarioNumber();
    const deepOutcomes = getActiveComprehensiveOutcomes();
    const quickCardCount = (CARDS || []).length;

    if (studyView) studyView.classList.add('chooser-active');
    if (studyView) studyView.classList.remove('comprehensive-active');
    if (sceneEl) sceneEl.classList.add('comprehensive-study-mode');
    if (cardsLayout) cardsLayout.style.display = 'none';

    const switchEl = $('study-depth-switch');
    if (switchEl) switchEl.style.display = 'none';
    const btnTogglePlan = $('btn-study-toggle-plan');
    if (btnTogglePlan) btnTogglePlan.style.display = 'none';
    const btnPdf = $('btn-study-pdf-download');
    if (btnPdf) btnPdf.style.display = 'none';

    const btnBackChoice = $('btn-study-back-choice');
    if (btnBackChoice) {
        btnBackChoice.innerHTML = '<i class="fas fa-arrow-left"></i> <span>Çalışma Seçimi</span>';
        btnBackChoice.onclick = () => {
            state.studyMode = 'free';
            state.returnToSummary = false;
            saveState();
            backStep('choice');
        };
    }
    const btnJumpPractice = $('btn-study-jump-practice');
    if (btnJumpPractice) {
        btnJumpPractice.onclick = () => {
            setupPracticeNewMode = true;
            goToStep('practice');
        };
    }

    chooserEl.innerHTML = `
        <div class="study-chooser-header">
            <span class="study-chooser-scope-pill"><i class="fas fa-layer-group"></i> ${esc(getActiveGrade())}. Sınıf · ${esc(examScopeLabel())} · ${esc(formatScenarioTitle(activeScenario))} · ${deepOutcomes.length} Öğrenme Çıktısı</span>
            <h2 class="study-chooser-title">Nasıl çalışmak istersin?</h2>
            <p class="study-chooser-sub">Çalışma derinliğini seç; içerideyken üst çubuktan istediğin zaman diğer moda geçebilirsin.</p>
        </div>
        <div class="study-chooser-grid">
            <div class="study-chooser-card" data-chooser-card="quick">
                <div class="study-chooser-card-top">
                    <span class="study-chooser-icon quick"><i class="fas fa-bolt"></i></span>
                    <span class="study-chooser-pill">Özet Akış</span>
                </div>
                <h3>Hızlı Tekrar</h3>
                <p>Sınav öncesi hızlı gözden geçirme</p>
                <ul class="study-chooser-list">
                    <li><i class="fas fa-check"></i> Kaydırmalı konu özetleri</li>
                    <li><i class="fas fa-check"></i> Temel kavramlar ve anahtar bilgiler</li>
                    <li><i class="fas fa-check"></i> Hızlı tekrar akışı</li>
                </ul>
                <button type="button" id="btn-chooser-quick" class="exam-btn-secondary study-chooser-cta" data-depth="quick">
                    <span>Hızlı Tekrara Başla</span> <i class="fas fa-arrow-right"></i>
                </button>
            </div>

            <div class="study-chooser-card featured" data-chooser-card="deep">
                <div class="study-chooser-card-top">
                    <span class="study-chooser-icon deep"><i class="fas fa-book-open"></i></span>
                    <span class="study-chooser-pill featured-pill">Önerilen</span>
                </div>
                <h3>Kapsamlı Hazırlık</h3>
                <p>Konuyu sıfırdan ayrıntılı öğrenme</p>
                <ul class="study-chooser-list">
                    <li><i class="fas fa-check"></i> Ayrıntılı konu anlatımı ve görseller</li>
                    <li><i class="fas fa-check"></i> Karşılaştırma tabloları ve örnekler</li>
                    <li><i class="fas fa-check"></i> Yazılıda dikkat kutuları ve hızlı kontrol</li>
                </ul>
                <button type="button" id="btn-chooser-deep" class="exam-btn-primary study-chooser-cta" data-depth="deep">
                    <span>Kapsamlı Hazırlığa Başla</span> <i class="fas fa-arrow-right"></i>
                </button>
            </div>
        </div>
    `;

    chooserEl.classList.remove('is-hidden');
    chooserEl.style.display = 'block';

    const chooseMode = (depth) => {
        state.studyModeChosen = true;
        state.studyDepth = depth;
        saveState();
        chooserEl.classList.add('is-hidden');
        chooserEl.style.display = 'none';
        if (studyView) studyView.classList.remove('chooser-active');
        if (cardsLayout) cardsLayout.style.display = '';
        if (btnTogglePlan) btnTogglePlan.style.display = '';
        if (btnPdf) btnPdf.style.display = '';
        renderStudy(state.studyCardIdx || 0);
    };

    const btnQuick = $('btn-chooser-quick');
    const btnDeep = $('btn-chooser-deep');
    if (btnQuick) btnQuick.onclick = () => chooseMode('quick');
    if (btnDeep) btnDeep.onclick = () => chooseMode('deep');
    return true;
}

// 3a. AŞAMA: KONU ÇALIŞMA EKRANI (Veri Kartları, Çalışma Planı & İnteraktif Deneyler)

function quickPilot() {
    return (loadedRevision === CONTENT_REVISION && getActiveGrade() === '7') ||
        (loadedRevision === GRADE6_CONTENT_REVISION && getActiveGrade() === '6' &&
            DATA?.questionPoolVersion === GRADE6_U1_POOL_VERSION) ||
        (loadedRevision === GRADE5_CONTENT_REVISION && getActiveGrade() === '5' &&
            Boolean(DATA?.grade5StudyV8980Loaded));
}

function studyBody(c, visualAssetPath, stream = false, lazy = false, heading = '') {
    const duplicate = heading && heading.toLocaleLowerCase('tr') === c.title?.toLocaleLowerCase('tr');
    const fold = stream && c.topics?.length > 2;
    return `
                ${c.eyebrow && (!stream || c.eyebrow !== 'ÖĞRENME ÇIKTISI · KONU ÖZETİ') ? `<div class="exam-card-eyebrow" style="font-size:0.8rem; font-weight:700; color:#38bdf8; text-transform:uppercase; letter-spacing:0.06em; margin: 4px 0 2px;">${esc(c.eyebrow)}</div>` : ''}
                ${duplicate ? '' : `<h2 class="exam-card-title">${esc(c.title)}</h2>`}

                <div class="exam-contentgrid ${!c.visual && !c.table ? 'exam-text-only' : ''}">
                    <div class="study-text-column">
                        ${c.concept_chain?.length ? `
                            <div class="chain-note">${esc(c.chain_relation || '')}</div>
                            <div class="chain">
                                ${c.concept_chain.map((item, j) => `<b>${esc(item)}</b>${j < c.concept_chain.length - 1 ? '<span aria-hidden="true">→</span>' : ''}`).join('')}
                            </div>
                        ` : ''}
                        ${c.lead ? `<p class="exam-lead">${esc(c.lead)}</p>` : ''}
                        ${(c.body || []).map(p => `<p class="exam-body-p">${esc(p)}</p>`).join('')}
                        ${c.facts?.length ? `
                            <dl class="facts">
                                ${c.facts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}
                            </dl>
                        ` : ''}
                        ${c.topics?.length ? `
                            ${fold ? `<details class="quick-topics"><summary>Alt başlıklar (${c.topics.length})</summary>` : ''}
                            <ul class="topics">
                                ${c.topics.map(t => `<li>${esc(t)}</li>`).join('')}
                            </ul>
                            ${fold ? '</details>' : ''}
                        ` : ''}
                        ${loadedRevision === '1' ? `<div class="exam-takeaway"><strong>📌 Aklında Kalsın:</strong> ${esc(c.takeaway)}</div>
                        ${c.misconception ? `<p class="exam-warning"><strong>⚠️ Karıştırma:</strong> ${esc(c.misconception)}</p>` : ''}` : ''}
                    </div>
                    <div class="exam-visualbox ${!c.visual && !c.table ? 'is-hidden' : ''} ${c.visual?.theme === 'dark' ? 'theme-dark diagram' : ''} ${visualAssetPath ? 'is-loading' : ''}" ${stream ? '' : 'id="exam-visual"'} ${visualAssetPath ? `data-lightbox-src="${esc(visualAssetPath)}" data-lightbox-caption="${esc(c.visual?.caption || '')}" title="Büyütmek için tıklayın"` : ''}>
                        ${visualAssetPath ? `<img class="exam-visual-img" src="${esc(visualAssetPath)}" alt="${esc(c.visual?.alt || '')}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high" loading="eager"'} decoding="async"><span class="exam-zoom-hint"><i class="fas fa-search-plus"></i> Büyüt</span>` : ''}
                        ${c.table ? cardTableHtml(c.table) : ''}
                        ${c.visual?.caption ? `<p class="exam-caption">${esc(c.visual.caption)}</p>` : (loadedRevision !== '3.0.0' && loadedRevision !== '6.0.0' ? '<p class="exam-caption">Şematik öğretim modeli; ölçekli değildir.</p>' : '')}
                    </div>
                </div>`;
}

function recordStudyVisit(cardIndex, isReviewMode) {
    if (!isReviewMode && refreshStudyTombstone()) return;
    const c = CARDS[cardIndex];
    state.studyCardIdx = cardIndex;
    // GA4: kart_goruntulendi etkinliği
    if (c && c.id) {
        trackFenUpEvent('kart_goruntulendi', {
            card_id: c.id
        });
    }

    // V8.9.0: Günlük seri takibi ve Uzay Çağı kartları (Galileo Rozeti)
    if (typeof window.checkAndUpdateStreak === 'function') {
        window.checkAndUpdateStreak();
    }
    if (c && c.outcome_id) {
        try {
            let allViewedCards = JSON.parse(examLocal.getItem('fenupx_viewed_cards') || '[]');
            if (!allViewedCards.includes(c.id)) {
                allViewedCards.push(c.id);
                examLocal.setItem('fenupx_viewed_cards', JSON.stringify(allViewedCards));
            }
            if (allViewedCards.length >= 10 && typeof window.unlockBadge === 'function') {
                window.unlockBadge('badge_kart_kasifi');
            }
        } catch (_) {}
    }
    if (c && c.outcome_id && c.outcome_id.startsWith('FB.7.1')) {
        try {
            let viewedCards = JSON.parse(examLocal.getItem('fenupx_viewed_space_cards') || '[]');
            if (!viewedCards.includes(c.id)) {
                viewedCards.push(c.id);
                examLocal.setItem('fenupx_viewed_space_cards', JSON.stringify(viewedCards));
            }
            if (viewedCards.length >= 6 && typeof window.unlockBadge === 'function') {
                window.unlockBadge('badge_galileo');
                window.unlockBadge('badge_kart_kasifi');
            }
        } catch (_) {}
    }

    if (isReviewMode) {
        if (state.attempt) {
            state.attempt.visitedCards = state.attempt.visitedCards || [];
            if (!state.attempt.visitedCards.includes(c.id)) {
                state.attempt.visitedCards.push(c.id);
            }
        }
    } else {
        const currentRev = loadedRevision || CONTENT_REVISION;
        state.activeStudyRevision = currentRev;
        const shouldPreserveExistingSaved = state.studySessionIsFresh && cardIndex === 0 && state.savedStudy &&
            (state.savedStudy.cardIdx > 0 || (quickPilot() && Number(state.savedStudy.scenarioNumber) !== getActiveScenarioNumber()) ||
             (state.savedStudy.contentRevision && state.savedStudy.contentRevision !== currentRev));

        if (!shouldPreserveExistingSaved) {
            let nextVisited = [];
            if (state.studySessionIsFresh) {
                nextVisited = quickPilot() ? [c.id] : Array.from(new Set([CARDS[0]?.id, c.id].filter(Boolean)));
                if (cardIndex > 0) state.studySessionIsFresh = false;
            } else {
                const prevVisited = (state.savedStudy && state.savedStudy.contentRevision === currentRev &&
                    (!quickPilot() || Number(state.savedStudy.scenarioNumber) === getActiveScenarioNumber()) && Array.isArray(state.savedStudy.visitedCards))
                    ? state.savedStudy.visitedCards
                    : [];
                nextVisited = prevVisited.includes(c.id) ? prevVisited : [...prevVisited, c.id];
            }
            state.savedStudy = {
                cardIdx: cardIndex,
                totalCards: CARDS.length,
                cardId: c.id,
                cardTitle: c.title,
                outcomeId: c.outcome_id,
                scenarioNumber: getActiveScenarioNumber(),
                examNumber: getActiveExamNumber(),
                contentRevision: currentRev,
                visitedCards: nextVisited,
                depth:'quick', anchor: state.savedStudy?.depth === 'quick' && state.savedStudy?.outcomeId === c.outcome_id ? state.savedStudy.anchor : null,
                updatedAt: Date.now()
            };
        }
        if (state.attempt && (!quickPilot() || Number(state.attempt.scenarioNumber) === getActiveScenarioNumber()) && (state.attempt.contentRevision || '1') === currentRev) {
            state.attempt.visitedCards = state.attempt.visitedCards || [];
            if (!state.attempt.visitedCards.includes(c.id)) {
                state.attempt.visitedCards.push(c.id);
            }
        }
    }
    saveState();
}

let quickObserver;
// Eşleşmeyen eski bağlantıdan açılan liste, kayıtlı konumu kendiliğinden değiştirmesin.
let quickFallback = false;
function renderQuickStream(panel, index, review, focus = null) {
    for (const [id, label] of [
        ['btn-study-back-choice', focus ? (focus.source === 'eval' ? 'Değerlendirme' : 'Özet') : state.evalReturn ? 'Provaya dön' : review ? 'Özet' : 'Geri'],
        ['btn-study-mode-deep', 'Kapsamlı'],
        ['btn-study-pdf-download', 'PDF'],
        ['btn-study-jump-practice', 'Prova']
    ]) {
        const compact = document.createElement('span');
        compact.className = 'quick-short';
        compact.textContent = label;
        $(id).append(compact);
    }
    const ids = [...new Set(CARDS.map(c => c.outcome_id))];
    const selected = focus?.outcome || (ids.includes(state.quickOutcome) ? state.quickOutcome : '');
    const visible = CARDS.filter(c => !selected || c.outcome_id === selected);
    const titles = new Map((DATA.allOutcomes || DATA.outcomes).map(o => [o.id, o]));
    const start = visible.includes(CARDS[index]) ? CARDS[index] : visible[0];
    panel.classList.remove('wide-table');
    panel.innerHTML = `
        ${focus ? '' : `<label class="quick-filter">Senaryo ${getActiveScenarioNumber()} · Öğrenme çıktısı
            <select id="quick-outcome">
                <option value="">Tüm çıktılar</option>
                ${ids.map(id => `<option value="${esc(id)}" ${selected === id ? 'selected' : ''}>${esc(id)} · ${esc(titles.get(id)?.short_title || titles.get(id)?.title || '')}</option>`).join('')}
            </select>
        </label>`}
        ${DATA?.questionPoolVersion === GRADE6_U1_POOL_VERSION && selected &&
            !getActiveComprehensiveOutcomes().some(doc => doc.outcome_id === selected) && !focus
            ? '<p>Kapsamlı Hazırlık bu öğrenme çıktısı için bu senaryoda açık değil.</p>' : ''}
        ${(() => {
            const items = buildCompactQuickItems(visible, DATA.allOutcomes || DATA.outcomes || []);
            return items.map((item, idx) => {
                const visualsHtml = (item.visuals || []).length ? `<div class="quick-outcome-visuals">${item.visuals.map(v => {
                    const vPath = appendAssetVersion((v.assetBase || ASSET_BASE) + v.asset);
                    return `<div class="exam-visualbox ${v.theme === 'dark' ? 'theme-dark diagram' : ''} is-loading" data-lightbox-src="${esc(vPath)}" data-lightbox-caption="${esc(v.caption || '')}" title="Büyütmek için tıklayın">
                        <img class="exam-visual-img" src="${esc(vPath)}" alt="${esc(v.alt || item.title)}" loading="eager" decoding="async">
                        <span class="exam-zoom-hint"><i class="fas fa-search-plus"></i> Büyüt</span>
                        ${v.caption ? `<p class="exam-caption">${esc(v.caption)}</p>` : ''}
                        ${(() => { const lbs = Array.isArray(v.quick_labels) && v.quick_labels.length ? v.quick_labels : (Array.isArray(v.panel_captions) && v.panel_captions.length ? v.panel_captions.map(p => p.title).filter(Boolean) : (Array.isArray(v.caption_tags) ? v.caption_tags : [])); return lbs.length ? `<div class="quick-visual-labels">${lbs.map(l => `<span class="quick-visual-chip">${esc(l)}</span>`).join('')}</div>` : ''; })()}
                        ${visualCreditHtml(v)}
                    </div>`;
                }).join('')}</div>` : '';
                return `<section class="study-card-content-area quick-section quick-outcome-section" data-card="${esc(item.cardIds[0] || '')}" data-card-ids="${esc(item.cardIds.join(','))}" data-outcome="${esc(item.outcome_id)}">
                    <div class="quick-outcome-header">
                        <span class="quick-outcome-code">${esc(item.outcome_id)}</span>
                        <h3 tabindex="-1">${esc(item.title)}</h3>
                        ${item.subtitle && !(DATA?.grade5StudyV8980Loaded && item.subtitle.trim() === item.title.trim()) ? `<p>${esc(item.subtitle)}</p>` : ''}
                    </div>
                    <ul class="quick-outcome-bullets">${item.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
                    ${(item.tables || []).map(t => `<div class="comp-table-scroll">${cardTableHtml(t)}</div>`).join('')}
                    ${visualsHtml}
                    ${item.watchout ? `<p class="exam-warning"><strong>⚠️ Karıştırma:</strong> ${esc(item.watchout)}</p>` : ''}
                </section>`;
            }).join('');
        })()}`;
    const select = $('quick-outcome');
    if (select) select.onchange = () => {
        quickFallback = false;
        state.quickOutcome = select.value;
        renderStudy(Math.max(0, CARDS.findIndex(c => c.outcome_id === select.value)));
        $('quick-outcome').focus({ preventScroll: true });
    };
    const isFs = Boolean(panel.closest('.fullscreen-study-active'));
    panel.tabIndex = -1;
    panel.scrollTop = 0;
    bindStudyImageLoading(panel);
    const sections = [...panel.querySelectorAll('.quick-section')];
    const targetSection = sections.find(s => (s.dataset.cardIds || '').split(',').includes(start?.id)) || sections[0];
    const target = targetSection;
    if (target && target !== sections[0]) {
        if (isFs) panel.scrollTop = target.offsetTop - sections[0].offsetTop;
        else target.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
    preloadStudyCardImages(CARDS.indexOf(start));
    panel.querySelectorAll('[data-lightbox-src]').forEach(box => {
        box.tabIndex = 0;
        box.setAttribute('role', 'button');
        box.setAttribute('aria-label', 'Büyüt · ' + box.querySelector('img').alt);
        box.onkeydown = event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                box.click();
            }
        };
    });
    if (focus) return;

    bindQuickStreamObserver(panel, review);
}

let quickObserverReview = false;
let quickTransitionLockUntil = 0;
let pendingQuickFsAnchor = null;

function getQuickRefInset(panel) {
    const filterH = panel.querySelector('.quick-filter')?.getBoundingClientRect().height || 0;
    return filterH + 12;
}

function captureQuickViewportAnchor(panel) {
    if (!panel || !panel.closest('.quick-stream')) return null;
    const sections = [...panel.querySelectorAll('.quick-section')];
    if (!sections.length) return null;
    const isFs = Boolean(panel.closest('.fullscreen-study-active'));
    const panelRect = panel.getBoundingClientRect();
    const containerTop = isFs ? panelRect.top : 0;
    const containerBottom = isFs ? panelRect.bottom : window.innerHeight;
    const refY = containerTop + getQuickRefInset(panel);
    const se = document.scrollingElement || document.documentElement;
    const atTop = isFs ? (panel.scrollTop <= 2) : (window.scrollY <= 2);
    const lastSec = sections[sections.length - 1];
    const lastRect = lastSec.getBoundingClientRect();
    const nearBottom = !atTop && (
        (sections.length > 1 && lastRect.top < containerBottom - 40 && lastRect.bottom <= containerBottom + 60)
        || (isFs
            ? (panel.scrollHeight > panel.clientHeight + 20 && (panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 48))
            : (se.scrollHeight > window.innerHeight + 20 && (window.scrollY + window.innerHeight >= se.scrollHeight - 48)))
    );

    let activeSec = null;
    if (atTop) {
        activeSec = sections[0];
    } else if (nearBottom) {
        activeSec = sections[sections.length - 1];
    } else {
        for (const sec of sections) {
            if (sec.getBoundingClientRect().top <= refY + 24) activeSec = sec;
        }
        if (!activeSec) {
            let bestOverlap = -1;
            for (const sec of sections) {
                const r = sec.getBoundingClientRect();
                const overlap = Math.max(0, Math.min(r.bottom, containerBottom) - Math.max(r.top, containerTop));
                if (overlap > bestOverlap) { bestOverlap = overlap; activeSec = sec; }
            }
        }
    }
    activeSec = activeSec || sections[0];
    const relOffset = refY - activeSec.getBoundingClientRect().top;
    return {
        outcomeId: activeSec.dataset.outcome || '',
        cardId: activeSec.dataset.card || '',
        relOffset,
        atTop,
        nearBottom
    };
}

function applyQuickAnchorScroll(panel, anchor) {
    if (!panel || !anchor) return;
    void panel.offsetHeight;
    const sections = [...panel.querySelectorAll('.quick-section')];
    const target = sections.find(s => anchor.outcomeId && s.dataset.outcome === anchor.outcomeId)
        || sections.find(s => anchor.cardId && s.dataset.card === anchor.cardId)
        || sections[0];
    if (!target) return;
    const isFs = Boolean(panel.closest('.fullscreen-study-active'));
    const inset = getQuickRefInset(panel);
    const se = document.scrollingElement || document.documentElement;
    if (isFs) {
        const maxTop = Math.max(0, panel.scrollHeight - panel.clientHeight);
        if (anchor.atTop) {
            panel.scrollTop = 0;
        } else if (anchor.nearBottom) {
            panel.scrollTop = maxTop;
        } else {
            const panelTop = panel.getBoundingClientRect().top;
            const secInPanel = target.getBoundingClientRect().top - panelTop + panel.scrollTop;
            const nextTop = Math.round(secInPanel - inset + anchor.relOffset);
            panel.scrollTop = Math.max(0, Math.min(maxTop, nextTop));
        }
    } else {
        panel.scrollTop = 0;
        const maxWinY = Math.max(0, se.scrollHeight - window.innerHeight);
        if (anchor.atTop) {
            window.scrollTo(0, 0);
        } else if (anchor.nearBottom) {
            window.scrollTo(0, maxWinY);
        } else {
            const secDocY = target.getBoundingClientRect().top + window.scrollY;
            const nextWinY = Math.round(secDocY - inset + anchor.relOffset);
            window.scrollTo(0, Math.max(0, Math.min(maxWinY, nextWinY)));
        }
    }
}

function restoreQuickViewportAnchor(panel, anchor) {
    if (!panel || !anchor) return;
    quickObserver?.disconnect();
    quickTransitionLockUntil = Date.now() + 700;
    pendingQuickFsAnchor = { anchor, until: Date.now() + 700 };
    applyQuickAnchorScroll(panel, anchor);
    const cardIdx = CARDS.findIndex(c => (anchor.cardId && c.id === anchor.cardId) || (anchor.outcomeId && c.outcome_id === anchor.outcomeId));
    if (cardIdx >= 0 && state.currentStep === 'study') recordStudyVisit(cardIdx, quickObserverReview);
    const finish = () => {
        if (!panel.isConnected || !panel.closest('.quick-stream')) return;
        applyQuickAnchorScroll(panel, anchor);
        quickTransitionLockUntil = Date.now() + 250;
        bindQuickStreamObserver(panel, quickObserverReview);
    };
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => requestAnimationFrame(finish));
    } else {
        finish();
    }
}

function bindQuickStreamObserver(panel, review = quickObserverReview) {
    quickObserver?.disconnect();
    quickObserverReview = Boolean(review);
    if (!panel || !panel.closest('.quick-stream')) return;
    const sections = [...panel.querySelectorAll('.quick-section')];
    if (!sections.length) return;
    const isFs = Boolean(panel.closest('.fullscreen-study-active'));
    const rootMargin = isFs
        ? '-80px 0px -' + Math.floor(Math.max(120, panel.clientHeight) * 0.25) + 'px 0px'
        : '-80px 0px -25% 0px';
    quickObserver = new IntersectionObserver(entries => {
        if (Date.now() < quickTransitionLockUntil) return;
        const se = document.scrollingElement || document.documentElement;
        const scrollOffset = isFs ? panel.scrollTop : window.scrollY;
        if (quickFallback && !quickObserverReview) {
            if (scrollOffset < 24) return;
            quickFallback = false;
        }
        if (state.currentStep !== 'study' || !panel.closest('.quick-stream')) return;
        const containerBottom = isFs ? panel.getBoundingClientRect().bottom : window.innerHeight;
        const lastRect = sections[sections.length - 1].getBoundingClientRect();
        const nearBottom = (sections.length > 1 && lastRect.top < containerBottom - 40 && lastRect.bottom <= containerBottom + 60)
            || (isFs
                ? (panel.scrollHeight > panel.clientHeight + 20 && (panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 48))
                : (se.scrollHeight > window.innerHeight + 20 && (window.scrollY + window.innerHeight >= se.scrollHeight - 48)));
        if (nearBottom) {
            const lastIdx = CARDS.findIndex(c => c.id === sections[sections.length - 1].dataset.card);
            if (lastIdx >= 0) recordStudyVisit(lastIdx, quickObserverReview);
            return;
        }
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const cardIdx = CARDS.findIndex(c => c.id === entry.target.dataset.card);
            if (cardIdx >= 0) recordStudyVisit(cardIdx, quickObserverReview);
        }
    }, { root: isFs ? panel : null, rootMargin });
    sections.forEach(section => quickObserver.observe(section));
}

function resolveQuickTarget(cardId, outcomeId, scenario) {
    if (scenario != null && Number(scenario) !== getActiveScenarioNumber()) return -1;
    if (!cardId && !outcomeId) return -1;
    return CARDS.findIndex(c => (!cardId || c.id === cardId) && (!outcomeId || c.outcome_id === outcomeId));
}


let pendingSavedStudyAnchor = null;
let studySaveTimer = null;
let studyRestoringUntil = 0;
let studyScrollIntentAt = 0;
function studyRecordAllowed() {
    return state.currentStep==='study' && state.studyMode==='free' && !state.focusedStudy &&
        !state.studyOnlyContext && !state.evalReturn && !state.returnToSummary;
}
function refreshStudyTombstone() {
    try {
        const remote=JSON.parse(examLocal.getItem(STORAGE_KEY)||'{}');
        const deleted=Number(remote.studyDeletedAt||0);
        if(deleted>Number(state.studyDeletedAt||0)) {
            state.studyDeletedAt=deleted;state.studySuppressedByRemoteDelete=true;
            if(Number(state.savedStudy?.updatedAt||0)<=deleted)state.savedStudy=null;
        }
    } catch (_) {}
    return !!state.studySuppressedByRemoteDelete;
}
function recordDeepStudy(outcomeId) {
    if(refreshStudyTombstone())return;
    const cardIdx=CARDS.findIndex(c=>c.outcome_id===outcomeId);
    if(cardIdx<0)return;
    const c=CARDS[cardIdx], previous=state.savedStudy;
    const same=previous?.outcomeId===outcomeId&&Number(previous?.examNumber)===getActiveExamNumber()&&Number(previous?.scenarioNumber)===getActiveScenarioNumber()&&previous?.contentRevision===loadedRevision;
    state.savedStudy={cardIdx,totalCards:CARDS.length,cardId:c.id,cardTitle:c.title,outcomeId,scenarioNumber:getActiveScenarioNumber(),examNumber:getActiveExamNumber(),contentRevision:loadedRevision||getActiveContentRevision(),visitedCards:[...new Set([...(same?previous.visitedCards||[]:[]),c.id])],depth:'deep',anchor:same&&previous.depth==='deep'?previous.anchor:null,updatedAt:Date.now()};
}
function persistStudyPosition(preserveTopOnExit = false) {
    if (!studyRecordAllowed() || Date.now()<studyRestoringUntil || refreshStudyTombstone()) return;
    const view=$('exam-view-study'), panel=$('exam-card-article');
    if (!view || !panel || view.classList.contains('is-hidden') || !state.savedStudy) return;
    try {
        const remote=JSON.parse(examLocal.getItem(STORAGE_KEY)||'{}');
        if (Number(remote.studyDeletedAt||0)>Number(state.savedStudy.updatedAt||0)) {
            state.savedStudy=null;state.studyDeletedAt=Math.max(state.studyDeletedAt||0,remote.studyDeletedAt);return;
        }
    } catch (_) {}
    if(state.studyDepth==='deep') {
        const anchor=captureDeepViewportAnchor(view,panel); if(!anchor)return;
        if(anchor.atTop && state.savedStudy?.anchor && !state.savedStudy.anchor.atTop && (preserveTopOnExit || Date.now()-studyScrollIntentAt>1600)) return;
        recordDeepStudy(state.deepOutcomeId);
        if(state.savedStudy)state.savedStudy.anchor=anchor;
    } else {
        const anchor=captureQuickViewportAnchor(panel); if(!anchor)return;
        if(anchor.atTop && state.savedStudy?.anchor && !state.savedStudy.anchor.atTop && (preserveTopOnExit || Date.now()-studyScrollIntentAt>1600)) return;
        if(anchor.outcomeId) {
            const idx=CARDS.findIndex(c=>c.outcome_id===anchor.outcomeId);
            if(idx>=0)recordStudyVisit(idx,false);
        }
        if(state.savedStudy){state.savedStudy.depth='quick';state.savedStudy.anchor=anchor;state.savedStudy.updatedAt=Date.now();}
    }
    saveState();
}
function restoreSavedStudyPosition() {
    const target=pendingSavedStudyAnchor; pendingSavedStudyAnchor=null;
    if(!target)return;
    const view=$('exam-view-study'),panel=$('exam-card-article');
    if(!view||!panel)return;
    studyRestoringUntil=Date.now()+1200;
    const apply=()=>{
        if(!studyRecordAllowed()||state.studyDepth!==target.depth||Date.now()>studyRestoringUntil)return;
        if(target.depth==='deep')applyDeepAnchorScroll(view,panel,target.anchor);
        else applyQuickAnchorScroll(panel,target.anchor);
    };
    requestAnimationFrame(()=>{apply();requestAnimationFrame(apply);});
    setTimeout(apply,250);setTimeout(apply,650);
}
if (typeof window!=='undefined' && typeof document!=='undefined') {
    for(const type of ['wheel','touchmove']) document.addEventListener(type,e=>{if(e.isTrusted&&studyRecordAllowed())studyScrollIntentAt=Date.now();},{capture:true,passive:true});
    document.addEventListener('keydown',e=>{if(e.isTrusted&&studyRecordAllowed()&&['Home','End','PageUp','PageDown','ArrowUp','ArrowDown',' '].includes(e.key))studyScrollIntentAt=Date.now();},true);
    document.addEventListener('scroll', () => {
        if(!studyRecordAllowed()||Date.now()<studyRestoringUntil)return;
        clearTimeout(studySaveTimer);studySaveTimer=setTimeout(persistStudyPosition,180);
    },true);
    window.addEventListener('pagehide',persistStudyPosition);
}

function resumeStudyPosition() {
    const saved = state.savedStudy;
    if (!quickPilot()) return saved?.cardIdx || 0;
    state.studyModeChosen = true;
    state.studyDepth = saved?.depth === 'deep' && hasComprehensiveStudy() ? 'deep' : 'quick';
    state.deepOutcomeId = state.studyDepth === 'deep' ? saved?.outcomeId || null : null;
    const idx = Number(saved?.examNumber || 1) === getActiveExamNumber()
        ? resolveQuickTarget(saved?.cardId, saved?.outcomeId, saved?.scenarioNumber) : -1;
    state.quickOutcome = CARDS[idx]?.outcome_id || '';
    if (idx < 0) {
        quickFallback = true;
        state.studySessionIsFresh = true;
        alert('Kayıt bu senaryoyla eşleşmedi. Tüm çıktılardan konu seçebilirsin.');
    }
    if (idx >= 0) pendingSavedStudyAnchor = saved.anchor ? {depth:state.studyDepth,anchor:saved.anchor,outcomeId:saved.outcomeId} : null;
    return Math.max(0, idx);
}

function renderStudy(cardIndex) {
    quickObserver?.disconnect();
    $('exam-view-study')?.querySelectorAll('.quick-short').forEach(el => el.remove());
    $('exam-view-study')?.classList.remove('quick-stream');
    $('scene-yazili')?.classList.remove('quick-stream-active');
    $('btn-study-jump-practice')?.style.removeProperty('display');
    stopAnimation();

    const studyView = $('exam-view-study');
    const sceneEl = $('scene-yazili');
    const cardPanelEl = $('exam-card-article');
    const focus = focusedStudyContext(state.focusedStudy);
    studyView?.classList.toggle('focused-study', !!focus);
    const chooserEl = $('study-mode-chooser');
    const cardsLayout = studyView?.querySelector('.exam-cards-layout');
    const btnTogglePlanEl = $('btn-study-toggle-plan');
    const btnPdfEl = $('btn-study-pdf-download');

    if (state.studyOnlyContext) {
        renderStudyOnlyView(studyView, cardPanelEl, chooserEl, cardsLayout);
        return;
    }

    setStudyFullscreenButton($('btn-study-fullscreen'), studyView);
    requestAnimationFrame(syncStudyReenter);

    // 7. Sınıf 1D1Y ilk girişinde 2 kartlı ön mod seçim ekranını göster
    if (hasComprehensiveStudy() && !state.studyModeChosen) {
        renderStudyModeChooser();
        return;
    }

    if (chooserEl) {
        chooserEl.classList.add('is-hidden');
        chooserEl.style.display = 'none';
    }
    if (studyView) studyView.classList.remove('chooser-active');
    if (cardsLayout) cardsLayout.style.display = '';
    if (btnTogglePlanEl) btnTogglePlanEl.style.display = '';
    if (btnPdfEl) btnPdfEl.style.display = '';

    syncStudyToolbarControls();

    if ((focus?.depth === 'deep') || (hasComprehensiveStudy() && state.studyDepth === 'deep')) {
        renderComprehensiveStudy(focus);
        if (focus) configureFocusedStudyToolbar(focus);
        return;
    }
    if (studyView) studyView.classList.remove('comprehensive-active');
    if (sceneEl) sceneEl.classList.remove('comprehensive-study-mode');
    if (cardPanelEl) cardPanelEl.classList.remove('comprehensive-mode');

    if (!CARDS || CARDS.length === 0) return;
    if (cardIndex < 0) cardIndex = 0;
    if (cardIndex >= CARDS.length) cardIndex = CARDS.length - 1;

    state.studyCardIdx = cardIndex;
    const c = CARDS[cardIndex];

    const isReviewMode = state.studyMode === 'review' && state.reviewCardIds?.length > 0;
    if (!quickPilot() && !focus) recordStudyVisit(cardIndex, isReviewMode);

    // Üst Araç Çubuğu: Tek Dönüş Kontrolü (Çalışma Seçimi veya Çalışma Özeti)
    const btnBackChoice = $('btn-study-back-choice');
    if (btnBackChoice) {
        if (state.returnToSummary || isReviewMode) {
            btnBackChoice.innerHTML = '<i class="fas fa-undo"></i> <span>Çalışma Özeti</span>';
            btnBackChoice.setAttribute('title', 'Çalışma özetine geri dön');
            btnBackChoice.onclick = () => {
                state.studyMode = 'free';
                state.returnToSummary = false;
                saveState();
                backStep('summary');
            };
        } else {
            btnBackChoice.innerHTML = '<i class="fas fa-arrow-left"></i> <span>Çalışma Seçimi</span>';
            btnBackChoice.setAttribute('title', 'Çalışma seçimine geri dön');
            btnBackChoice.onclick = () => {
                state.studyMode = 'free';
                state.returnToSummary = false;
                saveState();
                backStep('choice');
            };
        }
    }

    const btnTogglePlan = $('btn-study-toggle-plan');
    if (btnTogglePlan) {
        btnTogglePlan.onclick = () => toggleStudyPlan();
    }

    const btnJumpPractice = $('btn-study-jump-practice');
    if (btnJumpPractice) {
        btnJumpPractice.onclick = async () => {
            const activeRev = getActiveContentRevision();
            if (loadedRevision !== activeRev) {
                const ok = await loadData(activeRev);
                if (!ok) return;
            }
            setupPracticeNewMode = true;
            goToStep('practice');
        };
    }

    const btnFullscreen = $('btn-study-fullscreen');
    if (btnFullscreen) {
        btnFullscreen.onclick = () => toggleStudyFullscreen();
        const studyView = $('exam-view-study');
        const isFs = studyView?.classList.contains('fullscreen-study-active') || (typeof document !== 'undefined' && (document.fullscreenElement === studyView || document.webkitFullscreenElement === studyView));
        btnFullscreen.classList.toggle('active', !!isFs);
        btnFullscreen.setAttribute('aria-pressed', String(!!isFs));
        const fsTitle = isFs ? 'Tam Ekrandan Çık' : 'Tam Ekran Çalış';
        btnFullscreen.setAttribute('title', fsTitle);
        btnFullscreen.setAttribute('aria-label', fsTitle);
        btnFullscreen.innerHTML = isFs
            ? '<i class="fas fa-compress"></i>'
            : '<i class="fas fa-expand"></i>';
    }

    // İkinci dönüş kutusu gizlenir (Ders Ekranında Tek Dönüş Kontrolü Sözleşmesi)
    const returnSummaryBox = $('study-return-to-summary-box');
    if (returnSummaryBox) {
        returnSummaryBox.style.display = 'none';
    }

    if (quickPilot() || focus) {
        if (!studyView.classList.contains('fullscreen-study-active')) {
            btnFullscreen.setAttribute('aria-label', 'Tam ekran');
            sceneEl.scrollTop = 0;
            window.scrollTo(0, 0);
        }
        studyView.classList.add('quick-stream');
        sceneEl?.classList.add('quick-stream-active');
        $('exam-cardnav').replaceChildren();
        if (isReviewMode) btnJumpPractice.style.setProperty('display', 'none', 'important');
        if (state.evalReturn && isReviewMode) {
            btnBackChoice.innerHTML = '<span>Provaya dön</span>';
            btnBackChoice.title = 'Soru çözümüne dön';
            btnBackChoice.onclick = () => backStep('eval');
        }
        if (focus) configureFocusedStudyToolbar(focus);
        renderQuickStream(cardPanelEl, cardIndex, isReviewMode, focus);
        return;
    }

    // Sol Panel / Konu Çalışma Planı (Desktop Plan & Mobil Kompakt Seçici)
    const cardnav = $('exam-cardnav');
    if (cardnav && DATA.outcomes) {
        if (isReviewMode) {
            // Eksikleri Çalışma Modu: Sadece önerilen kartlar sırayla gezilir
            cardnav.innerHTML = `
                <div class="study-plan-header review-mode">
                    <h4><i class="fas fa-graduation-cap"></i> Eksikleri Çalış</h4>
                    <span class="study-plan-badge">${state.reviewCardIds.length} Önerilen Kart</span>
                </div>
                <div class="study-plan-review-list">
                    ${state.reviewCardIds.map((cid, rIdx) => {
                        const rCard = CARDS.find(x => x.id === cid);
                        if (!rCard) return '';
                        const cardIdxInAll = CARDS.findIndex(x => x.id === cid);
                        const isCurrent = (cardIdxInAll === cardIndex);
                        const isVisited = state.attempt?.visitedCards?.includes(cid);
                        return `
                            <button type="button" class="exam-cardnav-btn ${isCurrent ? 'active' : ''} ${isVisited ? 'visited' : ''}" data-study-card="${cardIdxInAll}" aria-pressed="${isCurrent}">
                                <b>${rIdx + 1}</b>
                                <span>${esc(rCard.title)}</span>
                                ${isVisited ? '<i class="fas fa-check cardnav-check" title="İncelendi"></i>' : ''}
                            </button>
                        `;
                    }).join('')}
                </div>
            `;
        } else {
            // Genel Konu Çalışma Modu: Senaryonun Öğrenme Çıktıları ("Çalışma Planın")
            const activeScenario = getActiveScenario();
            const activeOutcomeIds = new Set(activeScenario.allocation.map(a => a.outcome_id));
            const isFullPoolGrade = loadedRevision === GRADE5_CONTENT_REVISION || loadedRevision === GRADE6_CONTENT_REVISION || (activeScenario && (activeScenario.grade === 5 || activeScenario.grade === 6));
            const allOutcomes = DATA.allOutcomes || DATA.outcomes || [];
            const scenarioOutcomes = allOutcomes
                .filter(o => isFullPoolGrade || activeOutcomeIds.has(o.id))
                .sort((a, b) => {
                    const oA = OUTCOME_ORDER.indexOf(a.id);
                    const oB = OUTCOME_ORDER.indexOf(b.id);
                    return (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
                });

            cardnav.innerHTML = `
                <div class="study-plan-header">
                    <h4><i class="fas fa-tasks"></i> Çalışma Planın</h4>
                    <span class="study-plan-badge">${scenarioOutcomes.length} Konu</span>
                </div>

                <div class="study-mobile-outcome-picker">
                    <label class="exam-cardnav-label" for="exam-outcome-select"><i class="fas fa-book-reader"></i> Konu Seç:</label>
                    <select id="exam-outcome-select" class="exam-select">
                        ${scenarioOutcomes.map(o => `<option value="${esc(o.id)}" ${o.id === c.outcome_id ? 'selected' : ''}>${esc(o.id)}: ${esc(o.short_title || o.title)}</option>`).join('')}
                    </select>
                </div>

                <div class="study-plan-outcomes-list">
                    ${scenarioOutcomes.map(o => {
                        const isOutcomeActive = (o.id === c.outcome_id);
                        const outcomeCards = CARDS.filter(x => x.outcome_id === o.id);
                        return `
                            <div class="exam-cardnav-group study-plan-outcome-item ${isOutcomeActive ? 'active' : ''}" data-outcome-group="${esc(o.id)}">
                                <button type="button" class="exam-cardnav-group-header study-plan-outcome-head ${isOutcomeActive ? 'active' : ''}" data-outcome-id="${esc(o.id)}" aria-expanded="${isOutcomeActive}">
                                    <div class="study-outcome-meta">
                                        <span class="study-outcome-tag">${esc(o.id)}</span>
                                        <strong class="study-outcome-title">${esc(o.short_title || o.title)}</strong>
                                    </div>
                                    <div class="study-outcome-header-right" style="display: flex; align-items: center; gap: 8px;">
                                        <span class="outcome-card-count" style="font-size: 0.8rem; color: #64748b; font-weight: 500;">${outcomeCards.length} Kart</span>
                                        <span class="outcome-arrow">${isOutcomeActive ? '▾' : '▸'}</span>
                                    </div>
                                </button>
                                <div class="exam-cardnav-sublist study-plan-cards-sublist">
                                    ${outcomeCards.map((x, jInOutcome) => {
                                        const cardIdxInAll = CARDS.findIndex(card => card.id === x.id);
                                        const isCurrent = (cardIdxInAll === cardIndex);
                                        const activeVisited = state.studySessionIsFresh ? [c.id] : (state.savedStudy?.visitedCards || [c.id]);
                                        const isVisited = activeVisited.includes(x.id);
                                        return `
                                            <button type="button" class="exam-cardnav-btn ${isCurrent ? 'active' : ''} ${isVisited ? 'visited' : ''}" data-study-card="${cardIdxInAll}" aria-pressed="${isCurrent}">
                                                <b>${jInOutcome + 1}</b>
                                                <span>${esc(x.title)}</span>
                                                ${isVisited ? '<i class="fas fa-check cardnav-check" title="İncelendi"></i>' : ''}
                                            </button>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;

            const outcomeSelect = $('exam-outcome-select');
            if (outcomeSelect) {
                outcomeSelect.onchange = e => {
                    const targetIdx = CARDS.findIndex(card => card.outcome_id === e.target.value);
                    if (targetIdx !== -1) renderStudy(targetIdx);
                };
            }

            // V8.0 Akordiyon Tıklama Davranışı (Tekli Akordiyon Mantığı)
            cardnav.querySelectorAll('.exam-cardnav-group-header').forEach(headerBtn => {
                headerBtn.onclick = () => {
                    const groupEl = headerBtn.closest('.exam-cardnav-group');
                    if (!groupEl) return;
                    const isAlreadyActive = groupEl.classList.contains('active');

                    // Diğer tüm grupları daralt
                    cardnav.querySelectorAll('.exam-cardnav-group').forEach(otherGroup => {
                        if (otherGroup !== groupEl) {
                            otherGroup.classList.remove('active');
                            const otherHead = otherGroup.querySelector('.exam-cardnav-group-header');
                            if (otherHead) {
                                otherHead.classList.remove('active');
                                otherHead.setAttribute('aria-expanded', 'false');
                                const arrow = otherHead.querySelector('.outcome-arrow');
                                if (arrow) arrow.textContent = '▸';
                            }
                        }
                    });

                    // Tıklanan grubu toggle et
                    if (isAlreadyActive) {
                        groupEl.classList.remove('active');
                        headerBtn.classList.remove('active');
                        headerBtn.setAttribute('aria-expanded', 'false');
                        const arrow = headerBtn.querySelector('.outcome-arrow');
                        if (arrow) arrow.textContent = '▸';
                    } else {
                        groupEl.classList.add('active');
                        headerBtn.classList.add('active');
                        headerBtn.setAttribute('aria-expanded', 'true');
                        const arrow = headerBtn.querySelector('.outcome-arrow');
                        if (arrow) arrow.textContent = '▾';
                    }
                };
            });
        }

        cardnav.querySelectorAll('[data-study-card]').forEach(btn => {
            btn.onclick = () => renderStudy(Number(btn.dataset.studyCard));
        });

        // Aktif kartı görünür alana kaydır
        const activeNavBtn = cardnav.querySelector('.exam-cardnav-btn.active');
        if (activeNavBtn && activeNavBtn.getClientRects().length && typeof activeNavBtn.scrollIntoView === 'function') {
            try {
                activeNavBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } catch (_) {}
        }
    }

    // Sağ Panel (Aktif Konu Kartı - Profesyonel Eğitim Portalı Görünümü)
    const cardPanel = $('exam-card-article');
    if (cardPanel) {
        const visualAssetPath = c.visual?.asset ? appendAssetVersion(ASSET_BASE + c.visual.asset) : '';
        const outcome = (DATA.allOutcomes || DATA.outcomes || []).find(o => o.id === c.outcome_id);
        const outcomeCards = CARDS.filter(x => x.outcome_id === c.outcome_id);
        const idxInOutcome = outcomeCards.findIndex(x => x.id === c.id);
        const cardNumInOutcome = idxInOutcome !== -1 ? (idxInOutcome + 1) : 1;
        const isLastCard = (cardIndex === CARDS.length - 1);

        if (cardPanel) {
            cardPanel.classList.toggle('wide-table', c.layout === 'wide_table');
        }

        cardPanel.innerHTML = `
            <div class="study-card-content-area">
                <div class="study-card-top-meta">
                    <div class="study-meta-left">
                        <span class="outcome-pill-code">${esc(c.outcome_id)}</span>
                        ${isReviewMode ? `
                            <span class="study-counter-topic review-counter"><i class="fas fa-redo"></i> Tekrar Kartı ${state.reviewCardIds.indexOf(c.id) + 1} / ${state.reviewCardIds.length} <small style="opacity:0.75;">(Konuda ${cardNumInOutcome} / ${outcomeCards.length})</small></span>
                        ` : `
                            <span class="study-counter-topic"><i class="fas fa-clone"></i> Kart ${cardNumInOutcome} / ${outcomeCards.length}</span>
                        `}
                    </div>
                    ${outcome ? `
                        <details class="study-outcome-expandable">
                            <summary><i class="fas fa-info-circle"></i> Öğrenme Çıktısı: <span>${esc(outcome.short_title || outcome.id)}</span> <span class="study-outcome-expand-hint">(Detay)</span></summary>
                            <p class="study-outcome-full-desc">${esc(outcome.title)}${c.book_section ? `<br>Kitap başlığı: ${esc(c.book_section)}` : (outcome.book_ref ? `<br>MEB Ders Kitabı: ${esc(outcome.book_ref)}` : '')}</p>
                        </details>
                    ` : ''}
                    ${visualCreditHtml(c.visual)}
                    ${loadedRevision === '2.0.0' ? `<details class="exam-card-notes"><summary>Hatırlatmalar</summary><div class="exam-takeaway"><strong>📌 Aklında Kalsın:</strong> ${esc(c.takeaway)}</div>
                        ${c.misconception ? `<p class="exam-warning"><strong>⚠️ Karıştırma:</strong> ${esc(c.misconception)}</p>` : ''}</details>` : ''}
                </div>

                ${studyBody(c, visualAssetPath)}


            </div>

            <div class="exam-next-bar">
                <button id="exam-card-prev" class="exam-btn-secondary" ${cardIndex === 0 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i> Önceki Kart</button>
                <button id="exam-card-next" class="exam-btn-primary">
                    ${isReviewMode
                        ? (cardIndex === (state.reviewCardIds?.length ? CARDS.findIndex(x => x.id === state.reviewCardIds[state.reviewCardIds.length - 1]) : CARDS.length - 1)
                            ? 'Çalışma Özetime Dön <i class="fas fa-undo"></i>'
                            : 'Sonraki Kart <i class="fas fa-chevron-right"></i>')
                        : (isLastCard
                            ? 'Yazılı Provasına Geç <i class="fas fa-arrow-right"></i>'
                            : 'Sonraki Kart <i class="fas fa-chevron-right"></i>')}
                </button>
            </div>
        `;

        const prevBtn = $('exam-card-prev');
        const nextBtn = $('exam-card-next');
        if (prevBtn) {
            prevBtn.onclick = () => {
                if (isReviewMode && Array.isArray(state.reviewCardIds)) {
                    const currentRevIdx = state.reviewCardIds.indexOf(c.id);
                    if (currentRevIdx > 0) {
                        const prevCid = state.reviewCardIds[currentRevIdx - 1];
                        const targetIdx = CARDS.findIndex(x => x.id === prevCid);
                        if (targetIdx !== -1) renderStudy(targetIdx);
                    }
                } else {
                    renderStudy(cardIndex - 1);
                }
            };
        }

        if (nextBtn) {
            nextBtn.onclick = () => {
                if (isReviewMode && Array.isArray(state.reviewCardIds)) {
                    const currentRevIdx = state.reviewCardIds.indexOf(c.id);
                    if (currentRevIdx !== -1 && currentRevIdx < state.reviewCardIds.length - 1) {
                        const nextCid = state.reviewCardIds[currentRevIdx + 1];
                        const targetIdx = CARDS.findIndex(x => x.id === nextCid);
                        if (targetIdx !== -1) renderStudy(targetIdx);
                    } else {
                        state.studyMode = 'free';
                        state.returnToSummary = false;
                        saveState();
                        goToStep('summary');
                    }
                } else {
                    if (isLastCard) {
                        setupPracticeNewMode = true;
                        const activeRev = getActiveContentRevision();
                        if (loadedRevision !== activeRev) {
                            loadData(activeRev).then(ok => {
                                if (ok) goToStep('practice');
                            });
                        } else {
                            goToStep('practice');
                        }
                    } else {
                        renderStudy(cardIndex + 1);
                    }
                }
            };
        }

        // Görsel yükleme geçişi ve sessiz akıllı ön-yükleme (V8.9.52)
        const vBox = cardPanel.querySelector('#exam-visual');
        const vImg = vBox?.querySelector('img.exam-visual-img');
        if (vBox && vImg) {
            const markLoaded = () => {
                vBox.classList.remove('is-loading');
                vBox.classList.add('is-loaded');
            };
            if (vImg.complete && vImg.naturalWidth > 0) {
                markLoaded();
            } else {
                vImg.addEventListener('load', markLoaded, { once: true });
                vImg.addEventListener('error', markLoaded, { once: true });
            }
        }
        preloadStudyCardImages(cardIndex);

        // İnteraktif bileşenler
        const interId = c.visual?.interactive_id;
        if (interId === 'lift-hold-carry') setupMotion();
        if (interId === 'force-compare' || interId === 'distance-compare') setupCompare(interId);
        if (['mission-tools', 'debris-strategies', 'cosmic-levels'].includes(interId)) setupLearning(interId);
    }

    // Çalışma planı açık/kapalı durumunu yansıt
    applyStudyPlanState();
}

// Çalışma Planı Aç / Kapat Yönetimi (Genişleyen Ders Alanı)
export function applyStudyPlanState() {
    const layout = document.querySelector('.exam-cards-layout');
    const toggleBtn = $('btn-study-toggle-plan');
    const cardnav = $('exam-cardnav');
    const isOpen = !!state.studyPlanOpen;

    if (layout) {
        layout.classList.toggle('plan-collapsed', !isOpen);
    }
    if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
        toggleBtn.classList.toggle('active', isOpen);
        toggleBtn.innerHTML = '<i class="fas fa-list-ul"></i> <span>Konular</span>';
        toggleBtn.title = isOpen
            ? 'Konular listesini gizle ve kartı tam genişliğe çıkar'
            : 'Konular listesini göster';
    }
    if (cardnav) {
        cardnav.setAttribute('aria-hidden', String(!isOpen));
        if (!isOpen) {
            if (document.activeElement && cardnav.contains(document.activeElement)) {
                if (toggleBtn) toggleBtn.focus();
            }
        } else {
            const activeNavBtn = cardnav.querySelector('.exam-cardnav-btn.active');
            if (activeNavBtn && typeof activeNavBtn.scrollIntoView === 'function') {
                try {
                    activeNavBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                } catch (_) {}
            }
        }
    }
}

export function toggleStudyPlan() {
    state.studyPlanOpen = !state.studyPlanOpen;
    saveState();
    applyStudyPlanState();
}

// Tam Ekran / Odaklanmış Ders Modu Yönetimi (Native Fullscreen API + Mobil Sayfa İçi Zırh)
let studyFullscreenAnchor = null;
let studyReenterObserver = null;
function syncStudyReenter() {
    const view = $('exam-view-study');
    const main = $('btn-study-fullscreen');
    if (!view || !main) return;
    let btn = $('exam-study-reenter');
    if (!btn) {
        btn = document.createElement('button');
        btn.id = 'exam-study-reenter';
        btn.type = 'button';
        btn.className = 'exam-btn-secondary';
        btn.textContent = '⛶ Tam ekran';
        btn.setAttribute('aria-label', 'Tam ekran');
        btn.hidden = true;
        btn.onclick = () => enterStudyFullscreen();
        view.appendChild(btn);
    }
    const update = () => {
        const box = main.getBoundingClientRect();
        const valid = state.currentStep === 'study' && isExamSceneActive() &&
            !view.classList.contains('is-hidden') && !view.classList.contains('chooser-active') &&
            !view.classList.contains('fullscreen-study-active') && box.height > 0;
        const visible = valid && (box.bottom < 0 || box.top > window.innerHeight);
        btn.hidden = !visible;
        view.classList.toggle('study-reentry-visible', visible);
    };
    if (!studyReenterObserver && typeof IntersectionObserver !== 'undefined') {
        studyReenterObserver = new IntersectionObserver(update, { threshold: 0 });
        studyReenterObserver.observe(main);
        window.addEventListener('scroll', update, { passive:true });
        window.addEventListener('resize', update, { passive:true });
    }
    update();
}

function setStudyFullscreenButton(button, view) {
    if (!button) return;
    const active = view?.classList.contains('fullscreen-study-active') === true;
    const studyOnly = view?.classList.contains('study-only-active') === true;
    const label = active ? 'Tam ekrandan çık' : 'Tam ekran';
    button.innerHTML = studyOnly ? `<span>${label}</span>` :
        `<i class="fas fa-${active ? 'compress' : 'expand'}" aria-hidden="true"></i>`;
    button.classList.toggle('active', active);
    button.classList.toggle('btn-icon-only', !studyOnly);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('title', label);
    button.setAttribute('aria-label', label);
}

function getDeepStudyScrollOwner(studyView, panel) {
    const isScrollable = el => {
        if (!el) return false;
        const oy = getComputedStyle(el).overflowY;
        return (oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 4;
    };
    if (isScrollable(panel)) return panel;
    const contentArea = studyView?.querySelector('.study-card-content-area');
    if (isScrollable(contentArea)) return contentArea;
    const se = document.scrollingElement || document.documentElement;
    if (se && se.scrollHeight > window.innerHeight + 4) return window;
    return panel || contentArea || window;
}

function getDeepAnchorBlocks(panel) {
    if (!panel) return [];
    const compSections = [...panel.querySelectorAll('.comp-section-block')].filter(el => el.getClientRects().length > 0);
    if (compSections.length > 0) return compSections;
    const primary = [...panel.querySelectorAll('[data-outcome-id], .deep-section, .exam-deep-section, .exam-card-section, section, h2, h3, .exam-callout, .exam-tablewrap, figure')].filter(el => el.getClientRects().length > 0);
    if (primary.length > 0) return primary;
    return [...panel.querySelectorAll('p, li, div')].filter(el => el.getClientRects().length > 0 && el.getBoundingClientRect().height >= 16);
}

function captureDeepViewportAnchor(studyView, panel) {
    if (!studyView || !panel) return null;
    const owner = getDeepStudyScrollOwner(studyView, panel);
    const isWindow = (owner === window);
    const se = document.scrollingElement || document.documentElement;
    const scrollTop = isWindow ? window.scrollY : owner.scrollTop;
    const maxScroll = isWindow
        ? Math.max(0, (se?.scrollHeight || 0) - window.innerHeight)
        : Math.max(0, owner.scrollHeight - owner.clientHeight);
    const atTop = scrollTop <= 2;
    const nearBottom = !atTop && maxScroll > 20 && (scrollTop >= maxScroll - 32);
    const containerTop = isWindow ? 0 : owner.getBoundingClientRect().top;
    const refY = containerTop + 24;
    const blocks = getDeepAnchorBlocks(panel);
    let blockIdx = 0;
    if (nearBottom && blocks.length > 0) {
        blockIdx = blocks.length - 1;
    } else if (!atTop && blocks.length > 0) {
        for (let i = 0; i < blocks.length; i++) {
            if (blocks[i].getBoundingClientRect().top <= refY + 2) blockIdx = i;
        }
    }
    const block = blocks[blockIdx] || null;
    const relOffset = block ? (refY - block.getBoundingClientRect().top) : 0;
    return {
        atTop,
        nearBottom,
        scrollTop,
        ratio: maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0,
        blockIdx,
        blockCount: blocks.length,
        relOffset
    };
}

function applyDeepAnchorScroll(studyView, panel, anchor) {
    if (!studyView || !panel || !anchor) return;
    const owner = getDeepStudyScrollOwner(studyView, panel);
    const isWindow = (owner === window);
    const se = document.scrollingElement || document.documentElement;
    const maxScroll = isWindow
        ? Math.max(0, (se?.scrollHeight || 0) - window.innerHeight)
        : Math.max(0, owner.scrollHeight - owner.clientHeight);
    const setScroll = y => {
        const clamped = Math.max(0, Math.min(maxScroll, Math.round(y)));
        if (isWindow) window.scrollTo({ top: clamped, behavior: 'auto' });
        else owner.scrollTop = clamped;
    };
    if (anchor.atTop) { setScroll(0); return; }
    if (anchor.nearBottom) { setScroll(maxScroll); return; }
    const blocks = getDeepAnchorBlocks(panel);
    const block = (blocks.length === anchor.blockCount && blocks[anchor.blockIdx]) ? blocks[anchor.blockIdx] : null;
    if (block) {
        const currentScroll = isWindow ? window.scrollY : owner.scrollTop;
        const containerTop = isWindow ? 0 : owner.getBoundingClientRect().top;
        const refY = containerTop + 24;
        const delta = block.getBoundingClientRect().top - (refY - anchor.relOffset);
        setScroll(currentScroll + delta);
        return;
    }
    setScroll(anchor.scrollTop);
}

function restoreDeepViewportAnchor(studyView, panel, anchor) {
    if (!studyView || !panel || !anchor) return;
    applyDeepAnchorScroll(studyView, panel, anchor);
    requestAnimationFrame(() => {
        applyDeepAnchorScroll(studyView, panel, anchor);
        requestAnimationFrame(() => applyDeepAnchorScroll(studyView, panel, anchor));
    });
}

export function exitStudyFullscreen() {
    const studyView = $('exam-view-study');
    const btn = $('btn-study-fullscreen');
    const quickPanel = $('exam-card-article');
    const isQuick = Boolean(studyView?.classList.contains('quick-stream') && quickPanel);
    const wasFs = Boolean(studyView?.classList.contains('fullscreen-study-active'));
    const anchor = (isQuick && wasFs)
        ? captureQuickViewportAnchor(quickPanel) : null;
    const deepAnchor = (!isQuick && wasFs && quickPanel)
        ? captureDeepViewportAnchor(studyView, quickPanel) : null;
    if (anchor) quickObserver?.disconnect();

    if (studyView) {
        studyView.classList.remove('fullscreen-study-active');
        studyView.removeAttribute('data-fullscreen-mode');
        if (studyFullscreenAnchor?.parentNode) { studyFullscreenAnchor.replaceWith(studyView); studyFullscreenAnchor = null; }
    }
    if (typeof document !== 'undefined') {
        document.body.classList.remove('exam-fullscreen-open');
        try {
            if (document.fullscreenElement === studyView && typeof document.exitFullscreen === 'function') {
                const p = document.exitFullscreen();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } else if (document.webkitFullscreenElement === studyView && typeof document.webkitExitFullscreen === 'function') {
                document.webkitExitFullscreen();
            }
        } catch (_) {}
    }
    setStudyFullscreenButton(btn, studyView);
    applyStudyPlanState();
    if (isQuick && anchor) {
        restoreQuickViewportAnchor(quickPanel, anchor);
    } else if (isQuick) {
        quickPanel.scrollTop = 0;
        bindQuickStreamObserver(quickPanel);
    } else if (deepAnchor) {
        restoreDeepViewportAnchor(studyView, quickPanel, deepAnchor);
    }
    if (wasFs) requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!isExamSceneActive() || state.currentStep !== 'study') return;
        syncStudyReenter();
        const reenter = $('exam-study-reenter');
        const target = reenter && !reenter.hidden ? reenter : btn;
        target?.focus({ preventScroll: true });
    }));
}

export function enterStudyFullscreen() {
    const studyView = $('exam-view-study');
    if (!studyView) return;
    const btn = $('btn-study-fullscreen');
    const quickPanel = $('exam-card-article');
    const isQuick = Boolean(studyView.classList.contains('quick-stream') && quickPanel);
    const notFsYet = !studyView.classList.contains('fullscreen-study-active');
    const anchor = (isQuick && notFsYet)
        ? captureQuickViewportAnchor(quickPanel) : null;
    const deepAnchor = (!isQuick && notFsYet && quickPanel)
        ? captureDeepViewportAnchor(studyView, quickPanel) : null;
    if (anchor) quickObserver?.disconnect();

    if (!studyFullscreenAnchor) {
        studyFullscreenAnchor = document.createComment('study fullscreen return');
        studyView.before(studyFullscreenAnchor);
        document.body.appendChild(studyView);
    }
    studyView.classList.add('fullscreen-study-active');
    studyView.dataset.fullscreenMode = 'css';
    syncStudyReenter();
    if (typeof document !== 'undefined') {
        document.body.classList.add('exam-fullscreen-open');
    }

    setStudyFullscreenButton(btn, studyView);
    applyStudyPlanState();
    if (quickPanel) {
        quickPanel.tabIndex = -1;
        quickPanel.focus({ preventScroll: true });
    }
    if (isQuick && anchor) {
        restoreQuickViewportAnchor(quickPanel, anchor);
    } else if (isQuick) {
        bindQuickStreamObserver(quickPanel);
    } else if (deepAnchor) {
        restoreDeepViewportAnchor(studyView, quickPanel, deepAnchor);
    }
}

export function toggleStudyFullscreen() {
    const studyView = $('exam-view-study');
    if (!studyView) return;
    const isCurrentlyFs = studyView.classList.contains('fullscreen-study-active') || (typeof document !== 'undefined' && (document.fullscreenElement === studyView || document.webkitFullscreenElement === studyView));

    if (isCurrentlyFs) {
        exitStudyFullscreen();
    } else {
        enterStudyFullscreen();
    }
}

// 3b. AŞAMA: YAZILI PROVASI EKRANI (Kurulum & Tek Soru Akışı)
function formatExamCountdown(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
}

function stopExamCountdown(removeEl = false) {
    if (examTimerInterval) {
        clearInterval(examTimerInterval);
        examTimerInterval = null;
    }
    if (removeEl && typeof document !== 'undefined') {
        const el = $('exam-countdown');
        if (el) el.remove();
        const modal = $('exam-timeout-modal');
        if (modal) modal.remove();
    }
}

function updateExamCountdownUI(seconds) {
    const el = $('exam-countdown');
    if (!el) return;
    const sec = Math.max(0, Math.floor(Number(seconds) || 0));
    const valSpan = el.querySelector('#exam-countdown-value');
    const formatted = formatExamCountdown(sec);
    if (valSpan) valSpan.textContent = formatted;
    else el.textContent = `⏱️ ${formatted}`;
    el.classList.toggle('timer-warning', sec >= 60 && sec < 300);
    el.classList.toggle('timer-danger', sec < 60);
}

function showExamTimeoutModal() {
    if (typeof document === 'undefined') return;
    let modal = $('exam-timeout-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'exam-timeout-modal';
        modal.className = 'exam-timeout-modal-overlay';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
            <div class="exam-timeout-modal-card">
                <p class="exam-timeout-modal-msg">⏰ Sınav süresi tamamlandı! Provayı tamamlayıp öz değerlendirmeye geçmek ister misin?</p>
                <div class="exam-timeout-modal-actions">
                    <button type="button" id="btn-exam-timeout-eval" class="exam-btn-primary">Öz Değerlendirmeye Geç</button>
                    <button type="button" id="btn-exam-timeout-continue" class="exam-btn-secondary">Soruları İncelemeye Devam Et</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    const btnGoEval = modal.querySelector('#btn-exam-timeout-eval');
    if (btnGoEval) {
        btnGoEval.onclick = () => {
            const a = state.attempt;
            if (a) {
                const textarea = $('practice-text-ans');
                const activeIdx = typeof a.activeQuestionIndex === 'number' ? a.activeQuestionIndex : 0;
                const qId = a.ids?.[activeIdx];
                if (textarea && qId) {
                    if (textarea.value !== textarea.defaultValue) a.answers[qId] = textarea.value;
                }
                a.status = 'evaluating';
                a.evalQuestionIndex = 0;
                saveState();
            }
            modal.remove();
            goToStep('eval');
        };
    }
    const btnContinue = modal.querySelector('#btn-exam-timeout-continue');
    if (btnContinue) {
        btnContinue.onclick = () => {
            modal.remove();
        };
    }
}

function syncExamCountdown() {
    const a = state.attempt;
    if (!a || setupPracticeNewMode || state.currentStep !== 'practice' || a.solveMode === 'kagitta' || !a.timerEnabled) {
        stopExamCountdown(true);
        return;
    }
    const topBar = document.querySelector('#practice-active-box .practice-top-bar');
    if (!topBar) return;
    let countdownEl = $('exam-countdown');
    if (!countdownEl) {
        countdownEl = document.createElement('div');
        countdownEl.id = 'exam-countdown';
        countdownEl.className = 'exam-countdown-badge';
        countdownEl.setAttribute('role', 'timer');
        countdownEl.setAttribute('title', '40 Dakika Sınav Süresi');
        countdownEl.innerHTML = `<i class="fas fa-stopwatch" aria-hidden="true"></i> <span id="exam-countdown-value">40:00</span>`;
        const statusInfo = topBar.querySelector('.practice-status-info') || topBar;
        statusInfo.appendChild(countdownEl);
    }
    if (typeof a.timerRemainingSec !== 'number' || Number.isNaN(a.timerRemainingSec)) {
        a.timerRemainingSec = 40 * 60;
    }
    updateExamCountdownUI(a.timerRemainingSec);

    if (a.timerRemainingSec <= 0) {
        stopExamCountdown(false);
        if (!a.timerExpiredPromptShown) {
            a.timerExpiredPromptShown = true;
            saveState();
            showExamTimeoutModal();
        }
        return;
    }

    if (!examTimerInterval) {
        examTimerInterval = setInterval(() => {
            const cur = state.attempt;
            if (!cur || setupPracticeNewMode || state.currentStep !== 'practice' || cur.solveMode === 'kagitta' || !cur.timerEnabled) {
                stopExamCountdown(true);
                return;
            }
            cur.timerRemainingSec = Math.max(0, (Number(cur.timerRemainingSec) || 0) - 1);
            updateExamCountdownUI(cur.timerRemainingSec);
            if (cur.timerRemainingSec % 10 === 0 || cur.timerRemainingSec <= 0) {
                saveState();
            }
            if (cur.timerRemainingSec <= 0) {
                stopExamCountdown(false);
                if (!cur.timerExpiredPromptShown) {
                    cur.timerExpiredPromptShown = true;
                    saveState();
                    showExamTimeoutModal();
                }
            }
        }, 1000);
    }
}

export function setExamTimerRemaining(seconds) {
    if (!state.attempt) return;
    state.attempt.timerRemainingSec = Math.max(0, Math.floor(Number(seconds) || 0));
    if (state.attempt.timerRemainingSec > 0) {
        state.attempt.timerExpiredPromptShown = false;
    }
    saveState();
    syncExamCountdown();
}

function savedVector(question, attempt) {
    const grid = question.vector_grid;
    const answer = attempt.answerVectors?.[question.id];
    return grid && Number.isInteger(answer?.x) && Number.isInteger(answer?.y) &&
        Math.abs(answer.x) <= grid.horizontal && Math.abs(answer.y) <= grid.vertical ? answer : null;
}

function hasPracticeAnswer(questionId, attempt) {
    return !!(displayedAnswer(attempt, questionId).trim() || attempt.answerVectors?.[questionId]);
}

function vectorGridParts(question, answer, interactive) {
    const grid = question.vector_grid;
    const originX = grid.origin_x;
    const originY = grid.origin_y;
    const viewBox = `0 0 ${grid.width} ${grid.height}`;
    const source = esc(appendAssetVersion((question.assetBase || ASSET_BASE) + question.visual.asset));
    const options = (limit, current) => Array.from({length: limit * 2 + 1}, (_, index) => index - limit)
        .map(value => `<option value="${value}"${value === current ? ' selected' : ''}>${value}</option>`).join('');
    const endX = originX + (answer?.x || 0) * grid.step;
    const endY = originY - (answer?.y || 0) * grid.step;
    const hasArrow = !!(answer?.x || answer?.y);
    const status = answer
        ? `Uç nokta: yatay ${answer.x} kare, düşey ${answer.y} kare.`
        : 'Henüz ok çizilmedi.';
    const graphic = `<svg viewBox="${viewBox}" role="img" aria-label="${esc(question.visual.alt)}" data-vector-grid>
            <defs><marker id="exam-vector-tip-${interactive ? 'input' : 'review'}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1 L9 5 L1 9" fill="none" stroke="#224e83" stroke-width="2"/></marker></defs>
            <image href="${source}" width="${grid.width}" height="${grid.height}"/>
            <line data-vector-line x1="${originX}" y1="${originY}" x2="${endX}" y2="${endY}" stroke="#224e83" stroke-width="6"
                marker-end="url(#exam-vector-tip-${interactive ? 'input' : 'review'})" visibility="${hasArrow ? 'visible' : 'hidden'}"/>
        </svg>`;
    const controls = `${interactive ? `<p>Okun ucunu kareli zeminde seç veya C noktasına göre kare sayısını gir. Sağa ve yukarı artı, sola ve aşağı eksi değer kullan.</p>
            <div class="exam-vector-controls">
                <label>Yatay kare <select class="exam-select" data-vector-x><option value="">Seç</option>${options(grid.horizontal, answer?.x)}</select></label>
                <label>Düşey kare <select class="exam-select" data-vector-y><option value="">Seç</option>${options(grid.vertical, answer?.y)}</select></label>
                <button type="button" class="exam-btn-secondary" data-vector-clear>Oku sil</button>
            </div>` : ''}
        <p data-vector-status aria-live="polite">${status}</p>`;
    return { graphic, controls };
}

function renderVectorGrid(question, answer, interactive) {
    const { graphic, controls } = vectorGridParts(question, answer, interactive);
    return `<div class="exam-vector-response">${graphic}${controls}</div>`;
}

function bindVectorGrid(container, question, attempt, onChange) {
    const svg = container.querySelector('[data-vector-grid]');
    const line = container.querySelector('[data-vector-line]');
    const xInput = container.querySelector('[data-vector-x]');
    const yInput = container.querySelector('[data-vector-y]');
    const status = container.querySelector('[data-vector-status]');
    const grid = question.vector_grid;

    const update = () => {
        if (xInput.value === '' || yInput.value === '') {
            if (attempt.answerVectors) delete attempt.answerVectors[question.id];
            line.setAttribute('visibility', 'hidden');
            status.textContent = 'Henüz ok çizilmedi.';
        } else {
            const x = Number(xInput.value);
            const y = Number(yInput.value);
            attempt.answerVectors ||= {};
            attempt.answerVectors[question.id] = {x, y};
            line.setAttribute('x2', grid.origin_x + x * grid.step);
            line.setAttribute('y2', grid.origin_y - y * grid.step);
            line.setAttribute('visibility', x || y ? 'visible' : 'hidden');
            status.textContent = `Uç nokta: yatay ${x} kare, düşey ${y} kare.`;
        }
        onChange();
    };

    xInput.onchange = yInput.onchange = update;
    container.querySelector('[data-vector-clear]').onclick = () => {
        xInput.value = yInput.value = '';
        update();
    };
    svg.onclick = event => {
        const matrix = svg.getScreenCTM();
        if (!matrix) return;
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        const x = Math.round((point.x - grid.origin_x) / grid.step);
        const y = Math.round((grid.origin_y - point.y) / grid.step);
        if (Math.abs(x) > grid.horizontal || Math.abs(y) > grid.vertical) return;
        xInput.value = String(x);
        yInput.value = String(y);
        update();
    };
}

function renderPractice() {
    syncSharedHistoryOnly();
    const setupBox = $('practice-setup-box');
    const activeBox = $('practice-active-box');

    // Eğer aktif bir sınav oturumu yoksa veya kullanıcı "Yeni Prova" başlatmak istiyorsa kurulumu göster
    if (!state.attempt || setupPracticeNewMode) {
        stopExamCountdown(true);
        if (setupBox) setupBox.style.display = 'block';
        if (activeBox) activeBox.style.display = 'none';

        const setupScenario = getActiveScenario();
        const setupScNum = setupScenario.scenario;
        const setupHeading = $('exam-practice-setup-heading');
        if (setupHeading) {
            setupHeading.textContent = `${setupScenario.question_count} Soruluk Provanı Hazırla`;
        }
        const outcomeNamesMap = {
            'FB.5.1.1': 'Güneş’in yapısı',
            'FB.5.1.2': 'Ay’ın özellikleri',
            'FB.5.1.3': 'Ay’ın evreleri',
            'FB.5.1.4': 'Güneş, Dünya ve Ay',
            'FB.5.2.1': 'Kuvvet ve dinamometre',
            'FB.5.2.2': 'Basit dinamometre',
            'FB.5.2.3': 'Kütle ve ağırlık',
            'FB.5.2.4': 'Sürtünme kuvveti',
            'FB.5.3.1': 'Hücre ve organeller',
            'FB.5.3.2': 'Hücreden organizmaya',
            'FB.6.1.1': 'Gezegenler',
            'FB.6.1.2': 'Güneş sistemi modeli',
            'FB.6.1.3': 'Güneş ve Ay tutulmaları',
            'FB.6.1.4': 'Tutulma modelleri',
            'FB.6.2.1': 'Bileşke kuvvet',
            'FB.6.2.2': 'Dengelenmiş / dengelenmemiş kuvvetler',
            'FB.6.2.3': 'Sürat ve hız',
            'FB.6.3.1': 'Eşeyli ve eşeysiz üreme',
            'FB.7.1.1': 'Uzay araştırmaları',
            'FB.7.1.3': 'Uzay kirliliği',
            'FB.7.1.4': 'Yıldızların yaşamı',
            'FB.7.1.5': 'Evren',
            'FB.7.2.1': 'Fiziksel iş',
            'FB.7.2.2': 'Enerji'
        };
        const allocDescText = setupScenario.allocation.map(a => `${outcomeNamesMap[a.outcome_id] || a.outcome_id} (${a.count})`).join(', ');
        const setupDescEl = $('exam-practice-setup-description');
        if (setupDescEl) {
            setupDescEl.textContent = `Senaryo ${setupScNum} dağılımı: ${allocDescText} olmak üzere toplam ${setupScenario.question_count} açık uçlu sorudur. Çözüm biçimini seçerek başlayabilirsin.`;
        }

        const btnBackChoice = setupBox ? setupBox.querySelector('#btn-practice-setup-back') : $('btn-practice-back-choice');
        if (btnBackChoice) {
            btnBackChoice.onclick = () => {
                setupPracticeNewMode = false;
                backStep('choice');
            };
        }

        // Çözüm Modu Butonları (Ekranda / Kâğıtta)
        const btnModeScreen = $('btn-mode-screen');
        const btnModePaper = $('btn-mode-paper');
        const btnStartLabel = $('exam-start-practice-label');
        const setupSubtext = $('exam-setup-subtext');
        const timerCheckbox = $('exam-timer-enabled');
        const timerGroup = $('exam-timer-option-group');

        if (timerCheckbox) {
            timerCheckbox.checked = !!currentTimerEnabled;
            timerCheckbox.onchange = () => {
                currentTimerEnabled = !!timerCheckbox.checked;
            };
        }

        const updateSolveModeUI = (mode) => {
            currentSolveMode = mode;
            if (btnModeScreen) btnModeScreen.classList.toggle('active', mode === 'ekranda');
            if (btnModePaper) btnModePaper.classList.toggle('active', mode === 'kagitta');
            if (btnStartLabel) {
                btnStartLabel.textContent = (mode === 'kagitta') ? 'Soru Kâğıdını Hazırla' : 'Başla';
                $('exam-start-practice')?.setAttribute('aria-label', btnStartLabel.textContent);
            }
            if (setupSubtext) {
                setupSubtext.style.display = (mode === 'kagitta') ? 'block' : 'none';
            }
            if (timerGroup) {
                timerGroup.style.display = (mode === 'kagitta') ? 'none' : 'block';
            }
        };

        if (btnModeScreen && btnModePaper) {
            btnModeScreen.onclick = () => updateSolveModeUI('ekranda');
            btnModePaper.onclick = () => updateSolveModeUI('kagitta');
        }
        updateSolveModeUI(currentSolveMode);

        const profile = currentOyssProfile(setupScenario);
        const profileBadge = $('exam-selected-profile-badge');
        if (profileBadge && profile) {
            const { easy, medium, hard } = profile.counts;
            const note = [6, 9].includes(setupScenario.question_count) ? ' · FenUp X dağılımı' : '';
            profileBadge.textContent = `${easy} kolay · ${medium} orta · ${hard} zor · 100 puan${note}`;
        }

        // Başlat Butonu
        const btnStart = $('exam-start-practice');
        if (btnStart) {
            btnStart.onclick = () => startNewPractice();
        }
        return;
    }

    // Aktif sınav oturumu mevcut: Tek Soru Görünümünü Göster
    if (setupBox) setupBox.style.display = 'none';
    if (activeBox) activeBox.style.display = 'block';

    const a = state.attempt;
    const targetRev = a.contentRevision || '1';
    if (loadedRevision !== targetRev) {
        loadData(targetRev, false).then(ok => {
            if (ok && state.currentStep === 'practice') renderPractice();
        });
        return;
    }
    const questions = getAttemptQuestions(a);
    const missingQuestionsErr = (questions.length !== a.ids.length || questions.length === 0)
        ? 'Bu kayıttaki bazı sorular yüklenemedi veya soru listesi tutarsız.' : null;
    if (missingQuestionsErr && !isModernOyssAttempt(a)) {
        // Hata durumunda güvenli sıfırlama (eski kayıtlar)
        state.attempt = null;
        saveState();
        renderPractice();
        return;
    }

    // Soru puanları haritası yoksa oluştur (modern OYSS kayıtları eski 10/15/20 dağılımına düşürülmez)
    if (isModernOyssAttempt(a)) {
        if (!missingQuestionsErr && reconcileAttemptQuestionPoints(a, a.contentRevision || loadedRevision)) saveState();
    } else if (!a.questionPoints || Object.keys(a.questionPoints).length === 0) {
        a.questionPoints = calculateQuestionPoints(questions, 100);
        a.totalPoints = 100;
        saveState();
    }
    const practiceIntegrityErr = missingQuestionsErr || getAttemptIntegrityError(a);
    const existingPracticeGuard = activeBox.querySelector('#exam-integrity-guard-banner');
    if (existingPracticeGuard) existingPracticeGuard.remove();
    const btnPracticePdf = $('btn-practice-preview-print');
    const btnPracticePickerGuard = $('btn-practice-q-picker');
    const dropdownPickerGuard = $('practice-q-picker-dropdown');
    const navStripPracticeGuard = $('practice-question-nav-strip');
    const bottomBarPracticeGuard = activeBox.querySelector('.practice-bottom-bar');
    const qContainerPracticeGuard = $('practice-single-question-container');
    if (practiceIntegrityErr) {
        stopExamCountdown(true);
        if (btnPracticePdf) {
            btnPracticePdf.disabled = true;
            btnPracticePdf.style.setProperty('display', 'none', 'important');
            btnPracticePdf.setAttribute('aria-disabled', 'true');
        }
        if (btnPracticePickerGuard) {
            btnPracticePickerGuard.disabled = true;
            btnPracticePickerGuard.style.setProperty('display', 'none', 'important');
            btnPracticePickerGuard.onclick = null;
        }
        if (dropdownPickerGuard) {
            dropdownPickerGuard.innerHTML = '';
            dropdownPickerGuard.classList.add('is-hidden');
        }
        if (navStripPracticeGuard) {
            navStripPracticeGuard.innerHTML = '';
            navStripPracticeGuard.style.setProperty('display', 'none', 'important');
        }
        if (bottomBarPracticeGuard) bottomBarPracticeGuard.style.setProperty('display', 'none', 'important');
        const btnFinishGuard = $('btn-practice-finish');
        if (btnFinishGuard) {
            btnFinishGuard.disabled = true;
            btnFinishGuard.style.setProperty('display', 'none', 'important');
        }
        const currIndGuard = $('practice-current-indicator');
        if (currIndGuard) currIndGuard.textContent = 'Kayıt Güvenlik Kilidi';
        const answeredGuard = $('practice-answered-count-text');
        if (answeredGuard) answeredGuard.textContent = 'Puanlama ve PDF güvenlik nedeniyle durduruldu';
        const btnBackChoiceGuard = activeBox.querySelector('#btn-practice-back-choice') || $('btn-practice-back-choice');
        if (btnBackChoiceGuard) {
            btnBackChoiceGuard.onclick = () => backStep('choice');
        }
        renderAttemptIntegrityGuard(qContainerPracticeGuard, a, questions, practiceIntegrityErr);
        return;
    }
    if (btnPracticePdf) {
        btnPracticePdf.disabled = false;
        btnPracticePdf.style.removeProperty('display');
        btnPracticePdf.setAttribute('aria-disabled', 'false');
    }
    if (btnPracticePickerGuard) {
        btnPracticePickerGuard.disabled = false;
        btnPracticePickerGuard.style.removeProperty('display');
    }
    if (bottomBarPracticeGuard) bottomBarPracticeGuard.style.removeProperty('display');

    let activeIdx = typeof a.activeQuestionIndex === 'number' ? a.activeQuestionIndex : 0;
    if (activeIdx < 0) activeIdx = 0;
    if (activeIdx >= questions.length) activeIdx = questions.length - 1;
    a.activeQuestionIndex = activeIdx;

    // Üst Bar Geri Dön Butonu: Mevcut soru metnini güvenle saklar ve hazırlık tercihine döner
    const btnBackChoicePractice = activeBox.querySelector('#btn-practice-back-choice') || $('btn-practice-back-choice');
    if (btnBackChoicePractice) {
        btnBackChoicePractice.onclick = () => {
            const textarea = $('practice-text-ans');
            if (textarea && questions[activeIdx]) {
                if (textarea.value !== textarea.defaultValue) a.answers[questions[activeIdx].id] = textarea.value;
            }
            saveState();
            backStep('choice');
        };
    }

    // Üst Bar Durum Bilgileri
    const currInd = $('practice-current-indicator');
    if (currInd) {
        currInd.textContent = (a.solveMode === 'kagitta') ? 'Kâğıtta Çözüm' : `Soru ${activeIdx + 1} / ${questions.length}`;
        currInd.setAttribute('aria-label', currInd.textContent);
    }

    const modeInd = $('practice-mode-indicator');
    if (modeInd) {
        modeInd.innerHTML = (a.solveMode === 'kagitta')
            ? '<i class="fas fa-print"></i> Kâğıtta Çözüm'
            : '<i class="fas fa-laptop"></i> Ekranda Çözüm';
    }

    // Kompakt Soru Seçici Açılır Paneli (Mobil Tek Satır & Hızlı Soru Listesi)
    const btnQPicker = $('btn-practice-q-picker');
    const dropdownQPicker = $('practice-q-picker-dropdown');

    const closeQPicker = () => {
        if (dropdownQPicker) dropdownQPicker.classList.add('is-hidden');
        if (btnQPicker) {
            btnQPicker.classList.remove('active');
            btnQPicker.setAttribute('aria-expanded', 'false');
        }
    };
    closeQPicker();

    if (btnQPicker && dropdownQPicker) {
        if (a.solveMode === 'kagitta') {
            btnQPicker.onclick = null;
            btnQPicker.style.cursor = 'default';
        } else {
            btnQPicker.style.cursor = 'pointer';
            btnQPicker.onclick = (e) => {
                e.stopPropagation();
                const willOpen = dropdownQPicker.classList.contains('is-hidden');
                if (willOpen) {
                    const scNum = a.scenarioNumber || getActiveScenarioNumber();
                    const scObj = getActiveScenario();
                    const outcomeNames = {
                        'FB.5.1.1': 'Güneş’in Yapısı ve Dönme Hareketi',
                        'FB.5.1.2': 'Ay’ın Özellikleri ve Hareketleri',
                        'FB.5.1.3': 'Ay’ın Evreleri',
                        'FB.5.1.4': 'Güneş, Dünya ve Ay’ın Hareketleri',
                        'FB.5.2.1': 'Kuvvet ve Dinamometre',
                        'FB.5.2.2': 'Basit Dinamometre',
                        'FB.5.2.3': 'Kütle ve Ağırlık',
                        'FB.5.2.4': 'Sürtünme Kuvveti',
                        'FB.5.3.1': 'Hücre ve Organeller',
                        'FB.5.3.2': 'Hücreden Organizmaya',
                        'FB.6.1.1': 'Gezegenler',
                        'FB.6.1.2': 'Güneş Sistemi Modeli',
                        'FB.6.1.3': 'Tutulmalar',
                        'FB.6.1.4': 'Tutulma Modelleri',
                        'FB.6.2.1': 'Bileşke Kuvvet',
                        'FB.6.2.2': 'Dengelenmiş Kuvvetler',
                        'FB.6.2.3': 'Sürat ve Hız',
                        'FB.6.3.1': 'Eşeyli ve Eşeysiz Üreme',
                        'FB.7.1.1': 'Uzay Araştırmaları',
                        'FB.7.1.3': 'Uzay Kirliliği',
                        'FB.7.1.4': 'Yıldızların Yaşamı',
                        'FB.7.1.5': 'Evren',
                        'FB.7.2.1': 'Fiziksel İş',
                        'FB.7.2.2': 'Enerji'
                    };
                    const scAllocText = scObj.allocation.map(al => `${outcomeNames[al.outcome_id] || al.outcome_id} (${al.count} Soru)`).join(', ');

                    const isOyssPicker = Boolean(a.oyssVersion || a.profile === 'oyss');
                    dropdownQPicker.innerHTML = `
                        <div class="q-picker-list">
                            ${questions.map((qu, i) => {
                                const isCurrent = (i === activeIdx);
                                const isAnswered = hasPracticeAnswer(qu.id, a);
                                const pts = a.questionPoints?.[qu.id] || qu.score_weight || 15;
                                return `
                                    <div role="button" tabindex="0" aria-label="Soru ${i + 1}, ${pts} puan" aria-current="${isCurrent ? 'step' : 'false'}" class="q-picker-item ${isCurrent ? 'active' : ''} ${isAnswered ? 'answered' : ''}" data-picker-q="${i}">
                                        <div class="q-picker-item-left">
                                            <b class="q-picker-num">${i + 1}</b>
                                            <span class="q-picker-topic">${isOyssPicker ? `Soru ${i + 1}` : esc(qu.title)}</span>
                                        </div>
                                        <div class="q-picker-item-right">
                                            <span class="q-picker-pts">${pts} Puan</span>
                                            ${isCurrent
                                                ? '<span class="q-picker-badge current">Şu Anki</span>'
                                                : (isAnswered
                                                    ? '<span class="q-picker-badge answered"><i class="fas fa-check"></i> Yanıtlandı</span>'
                                                    : '<span class="q-picker-badge empty">Boş</span>')}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                        <details class="q-picker-scenario-details">
                            <summary><i class="fas fa-info-circle"></i> Senaryo ${scNum} Dağılımı</summary>
                            <div class="q-picker-scenario-body">
                                <p>${scAllocText} — Toplam 100 Puan</p>
                            </div>
                        </details>
                    `;

                    dropdownQPicker.querySelectorAll('[data-picker-q]').forEach(item => {
                        item.onkeydown = event => {
                            if (event.key !== 'Enter' && event.key !== ' ') return;
                            event.preventDefault();
                            item.click();
                            btnQPicker.focus();
                        };
                        item.onclick = () => {
                            const targetIdx = Number(item.dataset.pickerQ);
                            const textarea = $('practice-text-ans');
                            if (textarea && questions[activeIdx]) {
                                if (textarea.value !== textarea.defaultValue) a.answers[questions[activeIdx].id] = textarea.value;
                            }
                            a.activeQuestionIndex = targetIdx;
                            saveState();
                            closeQPicker();
                            renderPractice();
                        };
                    });

                    dropdownQPicker.classList.remove('is-hidden');
                    btnQPicker.classList.add('active');
                    btnQPicker.setAttribute('aria-expanded', 'true');
                } else {
                    closeQPicker();
                }
            };
        }
    }

    // Soru Kâğıdını Önizle / Yazdır Butonu
    const btnPreviewPrint = $('btn-practice-preview-print');
    if (btnPreviewPrint) {
        btnPreviewPrint.onclick = (e) => {
            e.preventDefault();
            openPrintPreview(btnPreviewPrint);
        };
    }

    // 1-7 Soru Gezinme Butonları (Nav Strip)
    const navStrip = $('practice-question-nav-strip');
    const bottomBar = activeBox.querySelector('.practice-bottom-bar');
    const qContainer = $('practice-single-question-container');

    if (a.solveMode === 'kagitta') {
        stopExamCountdown(true);
        // Kâğıtta Çözüm Modu: Odaklanmış sade bilgilendirme kartı
        if (navStrip) navStrip.style.display = 'none';
        if (bottomBar) bottomBar.style.display = 'none';

        if (qContainer) {
            qContainer.innerHTML = `
                <div class="paper-mode-active-card">
                    <div class="paper-mode-icon"><i class="fas fa-file-alt"></i></div>
                    <h3>Soru Kâğıdın Hazır!</h3>
                    <p>${questions.length} açık uçlu sorudan oluşan provan kâğıt üzerinde çözülmek üzere hazırlandı. Soruları kâğıt üzerinde çözdükten sonra cevaplarını kontrol etmek için aşağıdaki butona tıkla.</p>
                    <div class="paper-mode-actions">
                        <button type="button" class="exam-btn-primary" id="btn-paper-to-eval">
                            <i class="fas fa-check-circle"></i> <span>Çözdüm, Cevaplarımı Kontrol Et</span>
                        </button>
                        <button type="button" class="exam-btn-secondary" id="btn-paper-reopen-print">
                            <i class="fas fa-print"></i> <span>Soru Kâğıdını Tekrar Aç</span>
                        </button>
                    </div>
                </div>
            `;

            const btnPaperEval = $('btn-paper-to-eval');
            if (btnPaperEval) {
                btnPaperEval.onclick = () => {
                    a.status = 'evaluating';
                    a.evalQuestionIndex = 0;
                    saveState();
                    goToStep('eval');
                };
            }

            const btnPaperReopen = $('btn-paper-reopen-print');
            if (btnPaperReopen) {
                btnPaperReopen.onclick = () => openPrintPreview(btnPaperReopen);
            }
        }
        return;
    }

    // Ekranda Çözüm Modu: 1-7 Nav strip ve alt bar aktif
    if (navStrip) {
        navStrip.style.display = 'flex';
        navStrip.innerHTML = questions.map((q, i) => {
            const isAnswered = hasPracticeAnswer(q.id, a);
            const isCurrent = (i === activeIdx);
            return `
                <button type="button" class="q-nav-btn ${isCurrent ? 'active' : ''} ${isAnswered ? 'answered' : ''}" data-nav-q="${i}" title="Soru ${i + 1}" aria-label="Soru ${i + 1}" aria-current="${isCurrent ? 'step' : 'false'}">
                    ${i + 1}
                </button>
            `;
        }).join('');

        navStrip.querySelectorAll('[data-nav-q]').forEach(btn => {
            btn.onclick = () => {
                const textarea = $('practice-text-ans');
                if (textarea && questions[activeIdx]) {
                    if (textarea.value !== textarea.defaultValue) a.answers[questions[activeIdx].id] = textarea.value;
                }
                a.activeQuestionIndex = Number(btn.dataset.navQ);
                a.updatedAt = Date.now();
                saveState();
                renderPractice();
            };
        });
    }

    if (bottomBar) bottomBar.style.display = 'flex';

    // Tek Soru Konteyneri: PROVADA RUBRİK, İPUCU VEYA CEVAP KESİNLİKLE GÖSTERİLMEZ!
    const q = questions[activeIdx];
    const qPoints = a.questionPoints?.[q.id] || (q.score_weight || 14);

    if (qContainer && q) {
        const isOyssStudentView = isModernOyssAttempt(a);
        const vector = isOyssStudentView && q.vector_grid ? vectorGridParts(q, savedVector(q, a), true) : null;
        const visual = vector ? `<div class="exam-vector-response">${vector.graphic}</div>`
            : q.vector_grid ? renderVectorGrid(q, savedVector(q, a), true) : questionVisualHtml(q);

        const t = q.table;
        const tHeaders = t ? (t.headers || t.columns || []) : [];
        const tRows = t ? (t.rows || []) : [];
        const table = t ? `
            <div class="exam-tablewrap" ${isModernOyssAttempt(a) ? `tabindex="0" role="region" aria-label="${esc(t.caption || 'Soru tablosu')}"` : ''}>
                <table class="exam-table">
                    ${t.caption ? `<caption>${esc(t.caption)}</caption>` : ''}
                    <thead><tr>${tHeaders.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
                    <tbody>${tRows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>
            </div>
        ` : '';

        const vectorControls = vector ? `<div class="exam-vector-answer">${vector.controls}</div>` : '';
        const renderPart = isOyssStudentView ? partAnswerHtml(q, a, vectorControls) : null;
        const prior = renderPart ? previousAnswer(a, q.id) : '';
        const existingAnswer = a.answers[q.id] || '';
        const previousPilotQuestion = qContainer.dataset.pilotQuestion;
        qContainer.dataset.pilotQuestion = q.pilot_points || q.visual_draft ? q.id : '';

        qContainer.innerHTML = `
            <article class="exam-question-item practice-card">
                <div class="exam-qmeta">
                    <span>SORU ${activeIdx + 1} / ${questions.length}</span>
                    ${(isOyssStudentView || q.pilot_points || q.neutral_title || a.visualDraftVersion) ? '' : ` · <span>${esc(q.outcome_id)}</span> · <span>${names[q.difficulty] || ''}</span>`}
                    <span class="q-points-badge">${qPoints} Puan</span>
                </div>
                ${(isOyssStudentView || q.pilot_points || q.neutral_title || a.visualDraftVersion || (q.grade === 6 && q.exam === 2)) ? '' : `<h3 class="exam-qtitle">${esc(q.title)}</h3>`}
                ${isOyssStudentView ? oyssQuestionHtml(q.stem, table, visual, false, q.table?.visualEquivalent, renderPart) : `                <div class="exam-qgrid ${visual ? '' : 'noimage'}">
                    <div>
                        <p class="exam-body-p">${esc(q.stem)}</p>
                        ${table}
                    </div>
                    ${visual}
                </div>`}
                ${renderPart ? (prior ? `<details class="oyss-legacy-answer" open>
                    <summary>Önceki toplu cevap</summary><p>${esc(prior)}</p>
                </details>` : '') : `
                    ${vectorControls}
                    <label class="exam-answer-label" for="practice-text-ans">Cevabın ve Fen Bilimsel Gerekçen:</label>
                    <textarea id="practice-text-ans" class="exam-textarea" placeholder="Gerekçeli bilimsel cevabını buraya yaz...">${esc(existingAnswer)}</textarea>`}
            </article>
        `;

        if ((q.pilot_points || q.visual_draft) && previousPilotQuestion && previousPilotQuestion !== q.id) {
            qContainer.scrollIntoView({ block: 'start', behavior: 'instant' });
        }

        if (q.vector_grid) {
            bindVectorGrid(qContainer, q, a, () => {
                saveState();
                updateAnsweredCountText(questions);
                navStrip?.querySelector(`[data-nav-q="${activeIdx}"]`)?.classList.toggle('answered', hasPracticeAnswer(q.id, a));
            });
        }

        qContainer.querySelectorAll('#practice-text-ans, [data-oyss-answer-part]').forEach(textarea => {
            textarea.oninput = () => {
                writePracticeAnswer(a, q.id, textarea);
                saveState();
                textarea.value = textarea.dataset.oyssAnswerPart ? (a.partAnswers?.[q.id]?.[textarea.dataset.oyssAnswerPart] ?? '') : (a.answers?.[q.id] ?? '');
                textarea.defaultValue = textarea.value;
                updateAnsweredCountText(questions);
                if (typeof window.checkAndUpdateStreak === 'function') {
                    window.checkAndUpdateStreak();
                }
                // Nav strip rengini canlı güncelle
                const navBtn = navStrip ? navStrip.querySelector(`[data-nav-q="${activeIdx}"]`) : null;
                if (navBtn) {
                    navBtn.classList.toggle('answered', hasPracticeAnswer(q.id, a));
                }
            };
        });
    }

    // Alt Gezinme Butonları (Önceki Soru / Sonraki Soru / Provayı Bitir)
    const btnPrev = $('btn-practice-prev-q');
    if (btnPrev) {
        btnPrev.disabled = (activeIdx === 0);
        btnPrev.onclick = () => {
            if (activeIdx > 0) {
                const textarea = $('practice-text-ans');
                if (textarea && questions[activeIdx]) {
                    if (textarea.value !== textarea.defaultValue) a.answers[questions[activeIdx].id] = textarea.value;
                }
                a.activeQuestionIndex = activeIdx - 1;
                a.updatedAt = Date.now();
                saveState();
                renderPractice();
            }
        };
    }

    const btnNext = $('btn-practice-next-q');
    const btnFinish = $('btn-practice-finish');

    if (btnNext && btnFinish) {
        if (activeIdx < questions.length - 1) {
            btnNext.style.display = 'inline-flex';
            btnFinish.style.display = 'none';
            btnNext.onclick = () => {
                const textarea = $('practice-text-ans');
                if (textarea && questions[activeIdx]) {
                    if (textarea.value !== textarea.defaultValue) a.answers[questions[activeIdx].id] = textarea.value;
                }
                a.activeQuestionIndex = activeIdx + 1;
                a.updatedAt = Date.now();
                saveState();
                renderPractice();
            };
        } else {
            btnNext.style.display = 'none';
            btnFinish.style.display = 'inline-flex';
            btnFinish.disabled = Boolean(practiceIntegrityErr);
            btnFinish.setAttribute('aria-disabled', String(Boolean(practiceIntegrityErr)));
            btnFinish.onclick = () => {
                if (getAttemptIntegrityError(a)) {
                    alert('Bu kaydın puan planı ile rubrik ölçütleri uyuşmadığı için değerlendirme ve bitirme engellendi. Cevapların korundu.');
                    return;
                }
                const textarea = $('practice-text-ans');
                if (textarea && questions[activeIdx]) {
                    if (textarea.value !== textarea.defaultValue) a.answers[questions[activeIdx].id] = textarea.value;
                }

                const emptyIndices = [];
                questions.forEach((qu, i) => {
                    if (!hasPracticeAnswer(qu.id, a)) {
                        emptyIndices.push(i + 1);
                    }
                });

                if (emptyIndices.length > 0) {
                    const proceed = confirm(`Henüz yanıtlamadığın soru(lar) bulunuyor: Soru ${emptyIndices.join(', ')}.\n\nYine de provayı bitirip öz değerlendirmeye geçmek istiyor musun?`);
                    if (!proceed) return;
                }

                a.status = 'evaluating';
                a.evalQuestionIndex = 0;
                saveState();
                goToStep('eval');
            };
        }
    }

    updateAnsweredCountText(questions);
    syncExamCountdown();
}

function updateAnsweredCountText(questions) {
    const answeredCountEl = $('practice-answered-count-text');
    if (answeredCountEl && state.attempt) {
        if (state.attempt.solveMode === 'kagitta') {
            answeredCountEl.textContent = 'Kâğıtta Çözüm İçin Hazır';
        } else {
            const answeredCount = questions.filter(q => hasPracticeAnswer(q.id, state.attempt)).length;
            answeredCountEl.textContent = `${answeredCount} / ${questions.length} Yanıtlandı`;
        }
    }
}

let startingPractice = false;
async function startNewPractice() {
    if (startingPractice) return;
    startingPractice = true;
    try {
        const activeRev = getActiveContentRevision();
        const scenario = state.selectedScenario;
        const exam = state.selectedExam;
        const ok = await loadData(activeRev, false);
        if (activeRev !== getActiveContentRevision() || scenario !== state.selectedScenario ||
            exam !== state.selectedExam || state.currentStep !== 'practice' ||
            (!setupPracticeNewMode && state.attempt) || $('scene-yazili')?.classList.contains('is-hidden')) return;
        if (!ok || loadedRevision !== activeRev) throw new Error('Yeni içerik yüklenemedi.');
        const isSecondExam = getActiveExamNumber() === 2;
        const profileRuns = isSecondExam ? state.secondExamProfileRuns : state.profileRuns;
        const run = profileRuns[currentProfile] || 0;
        const nextHistory = structuredClone(isSecondExam ? state.secondExamHistory : state.history);
        const pilot = currentS5VisualPilot();
        const chosen = pilot ? {
            questions: pilot.questions,
            questionPoints: Object.fromEntries(pilot.questions.map(q => [q.id, q.pilot_points]))
        } : selectCurrentOyss(nextHistory);
        if (!pilot) for (const question of chosen.questions) {
            const previous = nextHistory[question.id];
            nextHistory[question.id] = { count: (previous?.count || 0) + 1, last: Date.now(), repeat_key: question.repeat_key };
        }
        const pointsMap = chosen.questionPoints || calculateQuestionPoints(chosen.questions, SCORING_POLICY.targetTotal);
        const criteriaMap = Object.fromEntries(chosen.questions.map(question => {
            const points = pointsMap[question.id];
            const criteria = chosen.questionPoints
                ? (pilot ? exactAttemptCriteria(question, points) : oyssCriteria(question, points))
                : distributeCriteriaPoints(question.rubric || [], points);
            return [question.id, criteria.map(c => ({
                ...c, contentRevision: activeRev, rubricRevision: pilot ? activeRev : DATA.oyssConfig.version
            }))];
        }));
        setupPracticeNewMode = false;
        state.reviewingEval = false;
        state.studyMode = 'free';
        state.returnToSummary = false;
        state.reviewCardIds = [];
        if (typeof window !== 'undefined') {
            window.scrollTo(0, 0);
        }
        const sceneYazili = $('scene-yazili');
        if (sceneYazili) {
            sceneYazili.scrollTop = 0;
        }
        if (!pilot) {
            if (isSecondExam) state.secondExamHistory = nextHistory;
            else state.history = nextHistory;
            profileRuns[currentProfile] = run + 1;
        }

        const curScenario = getActiveScenario();
        const timerCheckboxEl = $('exam-timer-enabled');
        const isTimerEnabled = (currentSolveMode !== 'kagitta') && !!(timerCheckboxEl ? timerCheckboxEl.checked : currentTimerEnabled);
        currentTimerEnabled = isTimerEnabled;
        if (isHistoricalGrade7Scenario5(state.attempt)) {
            state.historicalGrade7Scenario5 = structuredClone(state.attempt);
        }
        state.attempt = {
            grade: getActiveGrade(),
            scenarioNumber: curScenario.scenario,
            examNumber: getActiveExamNumber(),
            scenarioId: curScenario.id,
            contentRevision: activeRev,
            rubricRevision: pilot ? activeRev : DATA.oyssConfig.version,
            ...(pilot ? {} : { oyssVersion: DATA.oyssConfig.version, questionSnapshot: JSON.parse(JSON.stringify(chosen.questions)) }),
            questionPoolVersion: chosen.questionPoints ? DATA.questionPoolVersion : undefined,
            visualDraftVersion: currentGrade7VisualDraft()?.version,
            routeKey: crypto.randomUUID(),
            version: 2,
            scoringVersion: SCORING_POLICY.version,
            evaluationVersion: SCORING_POLICY.evaluationVersion,
            ids: chosen.questions.map(q => q.id),
            questionPoints: pointsMap,
            criteriaMap: criteriaMap,
            selectedCriteria: {},
            evaluatedQuestions: {},
            totalPoints: SCORING_POLICY.targetTotal,
            profile: currentProfile,
            repeats: chosen.repeats,
            solveMode: currentSolveMode,
            timerEnabled: isTimerEnabled,
            timerRemainingSec: isTimerEnabled ? (40 * 60) : 0,
            timerExpiredPromptShown: false,
            activeQuestionIndex: 0,
            evalQuestionIndex: 0,
            answers: {},
            evaluations: {},
            revealed: {},
            status: 'in_progress',
            finished: false,
            visitedCards: [],
            updatedAt: Date.now(),
            startedAt: Date.now()
        };
        saveState();
        renderPractice();
        updateBackControls();
        window.FenUpNavigation?.record(true);

        // Kâğıtta çözüm seçildiyse doğrudan baskı ve PDF modalını aç
        if (currentSolveMode === 'kagitta') {
            openPrintPreview();
        }
    } catch (err) {
        alert(err.message);
    } finally { startingPractice = false; }
}

export function reEvaluateWithCriteria() {
    if (!state.attempt || !Array.isArray(state.attempt.ids)) return;
    if (getAttemptIntegrityError(state.attempt)) {
        goToStep('eval', { replace: true });
        return;
    }
    ensureAttemptCriteriaMap(state.attempt);
    state.attempt.evaluationVersion = SCORING_POLICY.evaluationVersion;
    state.attempt.selectedCriteria = {};
    state.attempt.evaluatedQuestions = {};
    state.attempt.finished = false;
    state.attempt.status = 'evaluating';
    state.attempt.evalQuestionIndex = 0;
    state.reviewingEval = false;
    saveState();
    goToStep('eval');
}

// 4. AŞAMA: ÖLÇÜT TEMELLİ ÖZ DEĞERLENDİRME EKRANI (Tek Soru & Bilimsel Rubrik Kontrol Listesi)
function renderEval() {
    syncSharedHistoryOnly();
    if (!state.attempt) {
        goToStep('practice');
        return;
    }

    const a = state.attempt;
    const targetRev = a.contentRevision || '1';
    if (loadedRevision !== targetRev) {
        loadData(targetRev, false).then(ok => {
            if (ok && state.currentStep === 'eval') renderEval();
        });
        return;
    }
    const questions = getAttemptQuestions(a);
    if (questions.length !== a.ids.length || questions.length === 0) {
        goToStep('practice');
        return;
    }

    // Soru puanları ve ölçüt snapshot haritası yoksa tamamla (modern OYSS kayıtları korunur)
    if (isModernOyssAttempt(a)) {
        if (reconcileAttemptQuestionPoints(a, a.contentRevision || loadedRevision)) saveState();
    } else if (!a.questionPoints || Object.keys(a.questionPoints).length === 0) {
        a.questionPoints = calculateQuestionPoints(questions, 100);
        a.totalPoints = 100;
        saveState();
    }

    const evalIntegrityErr = getAttemptIntegrityError(a);
    const navStripGuard = $('eval-question-nav-strip');
    const progressGuard = $('eval-progress-text');
    const btnPrevGuard = $('btn-eval-prev-q');
    const btnNextGuard = $('btn-eval-next-q');
    const btnToSummaryGuard = $('btn-eval-to-summary');
    if (evalIntegrityErr) {
        if (navStripGuard) { navStripGuard.innerHTML = ''; navStripGuard.style.display = 'none'; }
        if (progressGuard) progressGuard.textContent = 'Puanlama güvenlik nedeniyle durduruldu';
        if (btnPrevGuard) btnPrevGuard.style.display = 'none';
        if (btnNextGuard) btnNextGuard.style.display = 'none';
        if (btnToSummaryGuard) btnToSummaryGuard.style.display = 'none';
        const btnEvalBackChoiceGuard = $('btn-eval-back-choice');
        if (btnEvalBackChoiceGuard) {
            btnEvalBackChoiceGuard.onclick = () => backStep('choice');
        }
        renderAttemptIntegrityGuard($('eval-single-question-container'), a, questions, evalIntegrityErr);
        return;
    }
    if (navStripGuard) navStripGuard.style.display = '';
    if (btnPrevGuard) btnPrevGuard.style.display = '';

    ensureAttemptCriteriaMap(a);

    let evalIdx = typeof a.evalQuestionIndex === 'number' ? a.evalQuestionIndex : 0;
    if (evalIdx < 0) evalIdx = 0;
    if (evalIdx >= questions.length) evalIdx = questions.length - 1;
    a.evalQuestionIndex = evalIdx;

    // Hazırlık Ekranına Dön Butonu: İlerlemeyi saklar ve hazırlık tercihine döner
    const btnEvalBackChoice = $('btn-eval-back-choice');
    if (btnEvalBackChoice) {
        btnEvalBackChoice.onclick = () => {
            saveState();
            backStep('choice');
        };
    }

    // Çalışma Özetime Dön Butonu (İnceleme modunda gösterilir)
    const btnReturnSummary = $('btn-eval-return-summary');
    if (btnReturnSummary) {
        if (state.reviewingEval) {
            btnReturnSummary.style.display = 'inline-flex';
            btnReturnSummary.onclick = () => {
                state.reviewingEval = false;
                saveState();
                backStep('summary');
            };
        } else {
            btnReturnSummary.style.display = 'none';
        }
    }

    // 1-7 Soru Gezinme Düğmeleri (Eval Strip)
    const navStrip = $('eval-question-nav-strip');
    if (navStrip) {
        navStrip.innerHTML = questions.map((q, i) => {
            const isEvaluated = !!(a.evaluatedQuestions && a.evaluatedQuestions[q.id]);
            const isCurrent = (i === evalIdx);
            return `
                <button type="button" class="q-nav-btn ${isCurrent ? 'active' : ''} ${isEvaluated ? 'eval-completed' : ''}" data-eval-q="${i}" title="Soru ${i + 1} (${isEvaluated ? 'Değerlendirildi' : 'Bekliyor'})" aria-label="Soru ${i + 1}: ${isEvaluated ? 'Değerlendirildi' : 'Bekliyor'}">
                    ${i + 1}
                </button>
            `;
        }).join('');

        navStrip.querySelectorAll('[data-eval-q]').forEach(btn => {
            btn.onclick = () => {
                if (typeof clearEvalNotice === 'function') clearEvalNotice();
                a.evalQuestionIndex = Number(btn.dataset.evalQ);
                saveState();
                renderEval();
            };
        });
    }

    // Tek Soru Değerlendirme Konteyneri
    const qContainer = $('eval-single-question-container');

    // Değerlendirme Uyarı ve Odaklama Yardımcıları
    const clearEvalNotice = () => {
        const box = qContainer?.querySelector('#eval-notice-box') || $('eval-notice-box');
        const txt = qContainer?.querySelector('#eval-notice-text') || $('eval-notice-text');
        if (box) {
            box.style.display = 'none';
            box.classList.add('is-hidden');
        }
        if (txt) {
            txt.textContent = '';
        }
    };

    const showEvalNotice = (msg) => {
        const box = qContainer?.querySelector('#eval-notice-box') || $('eval-notice-box');
        const txt = qContainer?.querySelector('#eval-notice-text') || $('eval-notice-text');
        if (box && txt) {
            txt.textContent = msg;
            box.style.display = 'flex';
            box.classList.remove('is-hidden');
            box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            alert(msg);
        }
        const btns = qContainer?.querySelector('.eval-main-decision-buttons');
        if (btns) {
            btns.classList.add('eval-attention-pulse');
            setTimeout(() => btns.classList.remove('eval-attention-pulse'), 1200);
        }
    };

    clearEvalNotice();

    const q = questions[evalIdx];
    const qPoints = a.questionPoints?.[q.id] || 15;
    const criteria = a.criteriaMap?.[q.id] || [];
    const selectedIds = a.selectedCriteria?.[q.id] || [];
    const isEvaluated = !!(a.evaluatedQuestions && a.evaluatedQuestions[q.id]);
    const currentQScore = criterionTotal(criteria, selectedIds);

    if (qContainer && q) {
        a.questionStatuses = a.questionStatuses || {};
        const qStatus = a.questionStatuses[q.id] || null;
        const isEvaluated = !!(a.evaluatedQuestions && a.evaluatedQuestions[q.id]);
        const isFullSelected = isEvaluated && (qStatus === 'full' || (currentQScore === qPoints && criteria.length > 0 && selectedIds.length === criteria.length));
        const isZeroSelected = isEvaluated && (qStatus === 'zero' || qStatus === 'empty' || qStatus === 'incorrect' || (currentQScore === 0 && selectedIds.length === 0));
        const isPartialSelected = (qStatus === 'partial' || (isEvaluated && !isFullSelected && !isZeroSelected && currentQScore > 0));
        const isPartialOpen = (qStatus === 'partial');

        const visual = questionVisualHtml(q, { showCredit: true });

        const t = q.table;
        const tHeaders = t ? (t.headers || t.columns || []) : [];
        const tRows = t ? (t.rows || []) : [];
        const table = t ? `
            <div class="exam-tablewrap" ${isModernOyssAttempt(a) ? `tabindex="0" role="region" aria-label="${esc(t.caption || 'Soru tablosu')}"` : ''}>
                <table class="exam-table">
                    ${t.caption ? `<caption>${esc(t.caption)}</caption>` : ''}
                    <thead><tr>${tHeaders.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
                    <tbody>${tRows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>
            </div>
        ` : '';

        const studentAns = displayedAnswer(a, q.id).trim();
        const studentVector = savedVector(q, a);

        qContainer.innerHTML = `
            <article class="exam-question-item eval-card">
                <div class="exam-qmeta">
                    <span>SORU ${evalIdx + 1} / ${questions.length}</span> · 
                    <span>${esc(q.outcome_id)}</span> · 
                    <span>${names[q.difficulty] || ''}</span>
                    <span class="q-points-badge">${qPoints} Puan</span>
                </div>
                ${q.pilot_points || q.neutral_title || a.visualDraftVersion || (q.grade === 6 && q.exam === 2) ? '' : `<h3 class="exam-qtitle">${esc(q.title)}</h3>`}
                ${isModernOyssAttempt(a) ? oyssQuestionHtml(q.stem, table, visual, false, q.table?.visualEquivalent) : `                <div class="exam-qgrid ${visual ? '' : 'noimage'}">
                    <div>
                        <p class="exam-body-p">${esc(q.stem)}</p>
                        ${table}
                    </div>
                    ${visual}
                </div>`}

                <!-- 1. Öğrencinin Kendi Cevabı -->
                <div class="eval-student-answer-box">
                    <h4><i class="fas fa-pencil-alt"></i> 1. Senin Verdiğin Cevap:</h4>
                    <div class="student-answer-content">
                        ${studentAns
                            ? esc(studentAns)
                            : (a.solveMode === 'kagitta'
                                ? '<div class="eval-paper-hint"><i class="fas fa-file-alt"></i> Bu provayı kâğıt üzerinde çözdün. Kâğıttaki çözümünü aşağıdaki örnek tam puanlık cevap ve ölçütlerle karşılaştırarak kendini değerlendir.</div>'
                                : '<em>(Bu soru için ekrana yazılı cevap girilmedi. Kendi çözümünü aşağıdaki örnek tam puanlık cevap ve ölçütlerle karşılaştırabilirsin.)</em>')}
                        ${studentVector ? renderVectorGrid(q, studentVector, false) : ''}
                    </div>
                </div>

                <!-- 2. Örnek Tam Puanlık Cevap Kutusu (Mavi/Yeşil vurgulu & Kalın kilit fen kavramları) -->
                <div class="eval-sample-answer-box">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <h4 style="margin: 0;"><i class="fas fa-check-circle" style="color: #10b981;"></i> 2. Örnek Tam Puanlık Cevap:</h4>
                        <span class="q-points-badge" style="background: rgba(16, 185, 129, 0.15); border-color: #10b981; color: #34d399;">${qPoints} Puan</span>
                    </div>
                    <p class="sample-answer-text">${formatSampleAnswerWithHighlights(getQuestionSampleAnswer(q))}</p>
                    ${q.answer_visual ? questionVisualHtml({...q, visual: q.answer_visual}) : ''}
                    <div class="eval-alt-note">
                        <i class="fas fa-info-circle"></i> ${esc(q.accepted_alternatives || 'Aynı bilimsel anlamı veren farklı ifadeler kabul edilir.')}
                    </div>
                </div>

                <!-- 3. Çocuk Dostu 3 Büyük Buton & "Kısmen Yaptım" Alt Seçim Paneli -->
                <div class="eval-decision-section">
                    <div class="eval-decision-header">
                        <h4><i class="fas fa-balance-scale" style="color: #38bdf8;"></i> 3. Kendi Cevabını Değerlendir:</h4>
                        <p class="eval-decision-sub">Örnek cevabı incele ve kendi yanıtına en uygun seçeneği belirle:</p>
                    </div>
                    <div id="eval-notice-box" class="eval-notice-box is-hidden" role="alert" style="display:none; margin: 10px 0; padding: 10px 14px; background: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); border-radius: 8px; color: #fbbf24; font-size: 0.9rem; align-items: center; gap: 8px;">
                        <i class="fas fa-exclamation-triangle"></i> <span id="eval-notice-text">Lütfen önce bu soru için bir değerlendirme seçin.</span>
                    </div>
                    <div class="eval-main-decision-buttons" role="group" aria-label="Cevap değerlendirme seçenekleri">
                        <button type="button" id="btn-eval-full" class="eval-choice-btn btn-eval-full ${isFullSelected ? 'active' : ''}" title="Cevabın örnek açıklamayı tam karşılıyorsa">
                            <div class="choice-btn-icon"><i class="fas fa-check-circle"></i></div>
                            <div class="choice-btn-content">
                                <span class="choice-btn-title">Tam Doğru Yaptım</span>
                                <span class="choice-btn-points">${qPoints} Puan</span>
                            </div>
                        </button>
                        <button type="button" id="btn-eval-partial" class="eval-choice-btn btn-eval-partial ${isPartialSelected ? 'active' : ''}" title="Cevabın örnek açıklamanın bir kısmını karşılıyorsa" aria-expanded="${isPartialOpen ? 'true' : 'false'}">
                            <div class="choice-btn-icon"><i class="fas fa-adjust"></i></div>
                            <div class="choice-btn-content">
                                <span class="choice-btn-title">Kısmen Yaptım</span>
                                <span class="choice-btn-points">Ölçütleri Seç</span>
                            </div>
                        </button>
                        <button type="button" id="btn-eval-zero" class="eval-choice-btn btn-eval-zero ${isZeroSelected ? 'active' : ''}" title="Soruyu yapamadıysan veya boş bıraktıysan">
                            <div class="choice-btn-icon"><i class="fas fa-times-circle"></i></div>
                            <div class="choice-btn-content">
                                <span class="choice-btn-title">Yapamadım / Boş Bıraktım</span>
                                <span class="choice-btn-points">0 Puan</span>
                            </div>
                        </button>
                    </div>

                    <!-- "Kısmen Yaptım" Alt Seçim Paneli (Akordiyon / Mini Panel) -->
                    <div id="eval-partial-breakdown" class="eval-partial-breakdown" style="${isPartialOpen ? 'display: block;' : 'display: none;'}">
                        <div class="partial-breakdown-header">
                            <i class="fas fa-clipboard-check"></i>
                            <h5>Hangi kısımları doğru yazdın?</h5>
                            <span class="partial-breakdown-hint">Cevabında yer alan maddeleri işaretle:</span>
                        </div>
                        <div class="eval-criteria-list" role="group" aria-label="Kısmi puan kriterleri">
                            ${criteria.map(c => {
                                const award = criterionAward(c, selectedIds);
                                const isChecked = award > 0;
                                const levels = c.partial_levels?.filter(level => level.points > 0);
                                if (levels?.length || c.partial_points) return `
                                    <label class="exam-criterion-item grade6-partial-criterion ${isChecked ? 'checked' : ''}" for="crit-${esc(c.id)}">
                                        <span class="criterion-body"><span class="criterion-text">${esc(c.text)}</span>
                                            <small>${esc(levels?.map(level => level.description).join(' ') || c.partial_description || c.partial_note || '')}</small></span>
                                        <select id="crit-${esc(c.id)}" class="exam-select exam-criterion-choice"
                                            data-criterion-id="${esc(c.id)}" ${state.reviewingEval ? 'disabled' : ''}>
                                            <option value="zero" ${award === 0 ? 'selected' : ''}>0 puan</option>
                                            ${levels?.length ? levels.map(level => `
                                                <option value="partial:${level.points}" ${award === level.points ? 'selected' : ''}>
                                                    ${level.points} puan · ${esc(level.description)}
                                                </option>`).join('') : `
                                                <option value="partial" ${award === c.partial_points ? 'selected' : ''}>${c.partial_points} puan · Kısmi</option>`}
                                            <option value="full" ${award === c.points ? 'selected' : ''}>${c.points} puan · Tam</option>
                                        </select>
                                    </label>`;
                                return `
                                    <label class="exam-criterion-item ${isChecked ? 'checked' : ''}" for="crit-${esc(c.id)}">
                                        <input type="checkbox" id="crit-${esc(c.id)}" class="exam-criterion-checkbox" data-criterion-id="${esc(c.id)}" ${isChecked ? 'checked' : ''} ${state.reviewingEval ? 'disabled' : ''}>
                                        <div class="criterion-custom-box" aria-hidden="true">
                                            <i class="fas fa-check"></i>
                                        </div>
                                        <div class="criterion-body">
                                            <span class="criterion-text">${esc(c.text)}</span>
                                        </div>
                                        <span class="criterion-point-badge">+${c.points} Puan</span>
                                    </label>
                                `;
                            }).join('')}
                        </div>
                        <div class="partial-breakdown-footer">
                            <div class="partial-live-sum">
                                <span>Seçilen Toplam:</span>
                                <strong id="partial-calc-score">${currentQScore} Puan</strong>
                            </div>
                            <button type="button" id="btn-confirm-partial" class="btn-confirm-partial" ${state.reviewingEval ? 'disabled' : ''}>
                                <i class="fas fa-check"></i> <span>Puanı Onayla ve Devam Et</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 4. Hesaplanan Soru Puanı ve Durum Göstergesi -->
                <div class="eval-score-live-box">
                    <div class="live-score-info">
                        <span class="live-score-label">Bu Sorudan Alınan Puan:</span>
                        <span class="live-score-val" id="eval-current-q-score">${!isEvaluated ? '—' : (isZeroSelected ? 0 : (isFullSelected ? qPoints : currentQScore))} <small>/ ${qPoints} Puan</small></span>
                    </div>
                    <div class="live-eval-status">
                        ${!isEvaluated
                            ? '<span class="status-badge pending"><i class="fas fa-pencil-alt"></i> Değerlendirme Bekliyor</span>'
                            : (!storageOK
                                ? '<span class="status-badge pending">Bu sekmede duruyor, henüz kaydedilmedi.</span>'
                                : isZeroSelected
                                ? '<span class="status-badge empty"><i class="fas fa-times-circle"></i> Yapamadım / Boş Bırakıldı (0 Puan)</span>'
                                : (isFullSelected
                                    ? '<span class="status-badge saved"><i class="fas fa-check-circle"></i> Tam Doğru Kaydedildi</span>'
                                    : `<span class="status-badge saved" style="background: rgba(245, 158, 11, 0.15); color: #fbbf24; border-color: rgba(245, 158, 11, 0.35);"><i class="fas fa-adjust"></i> Kısmi Puan (${currentQScore} Puan)</span>`))}
                    </div>
                </div>
            </article>
        `;

        qContainer.querySelector('.exam-qmeta').after(createStudyDepthChoices(q.outcome_id, 'eval', q.id));

        // Buton ve Checkbox olayları (İnceleme modunda salt okunur)
        if (!state.reviewingEval) {
            const btnFull = qContainer.querySelector('#btn-eval-full');
            const btnZero = qContainer.querySelector('#btn-eval-zero, .btn-eval-zero');
            const btnPartial = qContainer.querySelector('#btn-eval-partial, .btn-eval-partial');
            const breakdownEl = qContainer.querySelector('#eval-partial-breakdown');
            const btnConfirmPartial = qContainer.querySelector('#btn-confirm-partial');

            // 1. TAM DOĞRU YAPTIM
            if (btnFull) {
                btnFull.onclick = () => {
                    clearEvalNotice();
                    a.questionStatuses = a.questionStatuses || {};
                    a.questionStatuses[q.id] = 'full';
                    a.selectedCriteria = a.selectedCriteria || {};
                    a.selectedCriteria[q.id] = criteria.map(c => c.id);
                    a.evaluatedQuestions = a.evaluatedQuestions || {};
                    a.evaluatedQuestions[q.id] = true;
                    a.scores = a.scores || {};
                    a.scores[q.id] = qPoints;

                    btnFull.classList.add('active');
                    btnZero?.classList.remove('active');
                    btnPartial?.classList.remove('active');
                    if (breakdownEl) breakdownEl.style.display = 'none';

                    qContainer.querySelectorAll('.exam-criterion-checkbox, .exam-criterion-choice').forEach(cb => {
                        if (cb.tagName === 'SELECT') cb.value = 'full';
                        else cb.checked = true;
                        cb.closest('.exam-criterion-item')?.classList.add('checked');
                    });

                    const scoreValEl = $('eval-current-q-score');
                    if (scoreValEl) scoreValEl.innerHTML = `${qPoints} <small>/ ${qPoints} Puan</small>`;
                    const liveStatusEl = qContainer.querySelector('.live-eval-status');
                    if (liveStatusEl) {
                        liveStatusEl.textContent = saveState() ? 'Tam Doğru Kaydedildi' : 'Bu sekmede duruyor, henüz kaydedilmedi.';
                    }

                    const navBtn = navStrip?.querySelector(`[data-eval-q="${evalIdx}"]`);
                    if (navBtn) {
                        navBtn.classList.add('eval-completed');
                        navBtn.title = `Soru ${evalIdx + 1} (Değerlendirildi)`;
                        navBtn.setAttribute('aria-label', `Soru ${evalIdx + 1}: Değerlendirildi`);
                    }

                    const currentEvaluated = questions.filter(qu => !!(a.evaluatedQuestions && a.evaluatedQuestions[qu.id])).length;
                    const prgEl = $('eval-progress-text');
                    if (prgEl) prgEl.textContent = `${currentEvaluated} / ${questions.length} Değerlendirildi`;

                    saveState();

                    // V8.9: Küçük Newton ve Uzay Mühendisi Rozet Kontrolü
                    if (q.outcome_id === 'FB.7.1.2') {
                        if (typeof window.unlockBadge === 'function') window.unlockBadge('badge_modelci');
                    }

                    trackFenUpEvent('soru_degerlendirildi', {
                        question_id: q.id,
                        score: qPoints,
                        status: 'tam'
                    });

                    if (evalIdx < questions.length - 1) {
                        setTimeout(() => {
                            if (qContainer.contains(btnFull) && state.attempt === a && state.currentStep === 'eval' && a.evalQuestionIndex === evalIdx && a.questionStatuses[q.id] === 'full') {
                                a.evalQuestionIndex = evalIdx + 1;
                                saveState();
                                renderEval();
                            }
                        }, 300);
                    }
                };
            }

            // 2. YAPAMADIM / BOŞ BIRAKTIM (0 PUAN)
            const handleZeroStatus = () => {
                clearEvalNotice();
                a.questionStatuses = a.questionStatuses || {};
                a.questionStatuses[q.id] = 'zero';
                a.selectedCriteria = a.selectedCriteria || {};
                a.selectedCriteria[q.id] = [];
                a.evaluatedQuestions = a.evaluatedQuestions || {};
                a.evaluatedQuestions[q.id] = true;
                a.scores = a.scores || {};
                a.scores[q.id] = 0;

                btnZero?.classList.add('active');
                btnFull?.classList.remove('active');
                btnPartial?.classList.remove('active');
                if (breakdownEl) breakdownEl.style.display = 'none';

                qContainer.querySelectorAll('.exam-criterion-checkbox, .exam-criterion-choice').forEach(cb => {
                    if (cb.tagName === 'SELECT') cb.value = 'zero';
                    else cb.checked = false;
                    cb.closest('.exam-criterion-item')?.classList.remove('checked');
                });

                const scoreValEl = $('eval-current-q-score');
                if (scoreValEl) scoreValEl.innerHTML = `0 <small>/ ${qPoints} Puan</small>`;
                const liveStatusEl = qContainer.querySelector('.live-eval-status');
                if (liveStatusEl) {
                    liveStatusEl.innerHTML = '<span class="status-badge empty"><i class="fas fa-times-circle"></i> Yapamadım / Boş Bırakıldı (0 Puan)</span>';
                }

                const navBtn = navStrip?.querySelector(`[data-eval-q="${evalIdx}"]`);
                if (navBtn) {
                    navBtn.classList.add('eval-completed');
                    navBtn.title = `Soru ${evalIdx + 1} (Değerlendirildi)`;
                    navBtn.setAttribute('aria-label', `Soru ${evalIdx + 1}: Değerlendirildi`);
                }

                const currentEvaluated = questions.filter(qu => !!(a.evaluatedQuestions && a.evaluatedQuestions[qu.id])).length;
                const prgEl = $('eval-progress-text');
                if (prgEl) prgEl.textContent = `${currentEvaluated} / ${questions.length} Değerlendirildi`;

                saveState();

                trackFenUpEvent('soru_degerlendirildi', {
                    question_id: q.id,
                    score: 0,
                    status: 'yapamadim_bos'
                });

                if (evalIdx < questions.length - 1) {
                    setTimeout(() => {
                        if (qContainer.contains(btnZero) && state.attempt === a && state.currentStep === 'eval' && a.evalQuestionIndex === evalIdx && a.questionStatuses[q.id] === 'zero') {
                            a.evalQuestionIndex = evalIdx + 1;
                            saveState();
                            renderEval();
                        }
                    }, 300);
                }
            };

            if (btnZero) btnZero.onclick = handleZeroStatus;

            // 3. KISMEN YAPTIM
            if (btnPartial) {
                btnPartial.onclick = () => {
                    btnPartial.classList.add('active');
                    btnFull?.classList.remove('active');
                    btnZero?.classList.remove('active');

                    if (breakdownEl) {
                        breakdownEl.style.display = 'block';
                        breakdownEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }

                    a.questionStatuses = a.questionStatuses || {};
                    a.questionStatuses[q.id] = 'partial';
                    saveState();
                };
            }

            // Kriter Checkboxları
            qContainer.querySelectorAll('.exam-criterion-checkbox, .exam-criterion-choice').forEach(cb => {
                cb.onchange = () => {
                    a.questionStatuses = a.questionStatuses || {};
                    a.questionStatuses[q.id] = 'partial';
                    btnPartial?.classList.add('active');
                    btnFull?.classList.remove('active');
                    btnZero?.classList.remove('active');

                    const cId = cb.dataset.criterionId;
                    const choice = cb.tagName === 'SELECT' ? cb.value : (cb.checked ? 'full' : 'zero');
                    const partialId = cId + ':partial';
                    const currentSel = (a.selectedCriteria[q.id] || []).filter(id =>
                        id !== cId && id !== partialId && !id.startsWith(partialId + ':'));
                    if (choice !== 'zero') currentSel.push(choice.startsWith('partial') ? cId + ':' + choice : cId);
                    a.selectedCriteria[q.id] = currentSel;
                    const parentLabel = cb.closest('.exam-criterion-item');
                    if (parentLabel) parentLabel.classList.toggle('checked', choice !== 'zero');

                    const newScore = criterionTotal(criteria, currentSel);
                    const scoreValEl = $('eval-current-q-score');
                    if (scoreValEl) scoreValEl.innerHTML = `${newScore} <small>/ ${qPoints} Puan</small>`;
                    const partialSumEl = $('partial-calc-score');
                    if (partialSumEl) partialSumEl.textContent = `${newScore} Puan`;

                    const navBtn = navStrip?.querySelector(`[data-eval-q="${evalIdx}"]`);
                    if (currentSel.length > 0) {
                        clearEvalNotice();
                        a.evaluatedQuestions = a.evaluatedQuestions || {};
                        a.evaluatedQuestions[q.id] = true;
                        a.scores = a.scores || {};
                        a.scores[q.id] = newScore;
                        if (navBtn) {
                            navBtn.classList.add('eval-completed');
                            navBtn.title = `Soru ${evalIdx + 1} (Değerlendirildi)`;
                            navBtn.setAttribute('aria-label', `Soru ${evalIdx + 1}: Değerlendirildi`);
                        }
                    } else {
                        if (a.evaluatedQuestions) delete a.evaluatedQuestions[q.id];
                        if (a.scores) delete a.scores[q.id];
                        if (navBtn) {
                            navBtn.classList.remove('eval-completed');
                            navBtn.title = `Soru ${evalIdx + 1} (Bekliyor)`;
                            navBtn.setAttribute('aria-label', `Soru ${evalIdx + 1}: Bekliyor`);
                        }
                    }

                    const currentEvaluated = questions.filter(qu => !!(a.evaluatedQuestions && a.evaluatedQuestions[qu.id])).length;
                    const prgEl = $('eval-progress-text');
                    if (prgEl) prgEl.textContent = `${currentEvaluated} / ${questions.length} Değerlendirildi`;

                    saveState();
                };
            });

            // 4. PUANI ONAYLA VE DEVAM ET
            if (btnConfirmPartial) {
                btnConfirmPartial.onclick = () => {
                    clearEvalNotice();
                    const currentSel = a.selectedCriteria[q.id] || [];
                    const newScore = criterionTotal(criteria, currentSel);

                    if (currentSel.length === 0) {
                        const confirmZero = confirm("Hiçbir ölçüt seçmediniz. Bu soru için 0 puan kaydedilmesini onaylıyor musunuz?");
                        if (!confirmZero) return;
                    }

                    a.evaluatedQuestions = a.evaluatedQuestions || {};
                    a.evaluatedQuestions[q.id] = true;
                    a.scores = a.scores || {};
                    a.scores[q.id] = newScore;
                    a.questionStatuses = a.questionStatuses || {};
                    if (newScore === qPoints) a.questionStatuses[q.id] = 'full';
                    else if (newScore > 0) a.questionStatuses[q.id] = 'partial';
                    else a.questionStatuses[q.id] = 'zero';

                    const navBtn = navStrip?.querySelector(`[data-eval-q="${evalIdx}"]`);
                    if (navBtn) {
                        navBtn.classList.add('eval-completed');
                        navBtn.title = `Soru ${evalIdx + 1} (Değerlendirildi)`;
                        navBtn.setAttribute('aria-label', `Soru ${evalIdx + 1}: Değerlendirildi`);
                    }

                    const currentEvaluated = questions.filter(qu => !!(a.evaluatedQuestions && a.evaluatedQuestions[qu.id])).length;
                    const prgEl = $('eval-progress-text');
                    if (prgEl) prgEl.textContent = `${currentEvaluated} / ${questions.length} Değerlendirildi`;

                    const persisted = saveState();
                    const liveStatusEl = qContainer.querySelector('.live-eval-status');
                    if (liveStatusEl) {
                        liveStatusEl.textContent = persisted ? `${newScore} Puan Kaydedildi` : 'Bu sekmede duruyor, henüz kaydedilmedi.';
                    }

                    // V8.9: Küçük Newton ve Uzay Mühendisi Rozet Kontrolü
                    if (q.outcome_id === 'FB.7.1.2') {
                        if (typeof window.unlockBadge === 'function') window.unlockBadge('badge_modelci');
                    }

                    trackFenUpEvent('soru_degerlendirildi', {
                        question_id: q.id,
                        score: newScore,
                        status: a.questionStatuses[q.id]
                    });

                    if (evalIdx < questions.length - 1) {
                        setTimeout(() => {
                            if (state.attempt !== a || state.currentStep !== 'eval' || a.evalQuestionIndex !== evalIdx) return;
                            a.evalQuestionIndex = evalIdx + 1;
                            saveState();
                            renderEval();
                        }, 300);
                    } else {
                        renderEval();
                    }
                };
            }
        }
    }

    // İlerleme Metni
    const evaluatedCount = questions.filter(qu => !!(a.evaluatedQuestions && a.evaluatedQuestions[qu.id])).length;
    const progressEl = $('eval-progress-text');
    if (progressEl) progressEl.textContent = `${evaluatedCount} / ${questions.length} Değerlendirildi`;

    // Alt Gezinme Butonları (Önceki / Değerlendirmeyi Kaydet ve İlerle / Çalışma Özetim)
    const btnPrev = $('btn-eval-prev-q');
    if (btnPrev) {
        btnPrev.disabled = (evalIdx === 0);
        btnPrev.onclick = () => {
            if (evalIdx > 0) {
                clearEvalNotice();
                a.evalQuestionIndex = evalIdx - 1;
                saveState();
                renderEval();
            }
        };
    }

    const btnNext = $('btn-eval-next-q');
    const btnToSummary = $('btn-eval-to-summary');

    if (btnNext && btnToSummary) {
        if (evalIdx < questions.length - 1) {
            btnNext.style.display = 'inline-flex';
            btnNext.innerHTML = '<span>Değerlendirmeyi Kaydet ve İlerle</span> <i class="fas fa-arrow-right"></i>';
            btnToSummary.style.display = 'none';

            let isAdvancing = false;
            btnNext.onclick = () => {
                if (isAdvancing) return;
                let isEval = !!(a.evaluatedQuestions && a.evaluatedQuestions[q.id]);
                if (!isEval && a.selectedCriteria && (a.selectedCriteria[q.id] || []).length > 0) {
                    a.evaluatedQuestions = a.evaluatedQuestions || {};
                    a.evaluatedQuestions[q.id] = true;
                    const cScore = criterionTotal(criteria, a.selectedCriteria[q.id] || []);
                    a.scores = a.scores || {};
                    a.scores[q.id] = cScore;
                    isEval = true;
                }
                if (!isEval) {
                    showEvalNotice('Lütfen önce bu soru için öz değerlendirmenizi yapın (Tam Doğru, Kısmen Yaptım veya Yapamadım).');
                    return;
                }
                isAdvancing = true;
                a.evalQuestionIndex = evalIdx + 1;
                saveState();
                renderEval();
            };
        } else {
            btnNext.style.display = 'none';
            btnToSummary.style.display = 'inline-flex';
            btnToSummary.innerHTML = '<i class="fas fa-chart-pie"></i> <span>Değerlendirmeyi Kaydet ve Özete Geç</span>';

            btnToSummary.onclick = () => {
                if (state.reviewingEval) {
                    state.reviewingEval = false;
                    saveState();
                    goToStep('summary');
                    return;
                }

                let isEval = !!(a.evaluatedQuestions && a.evaluatedQuestions[q.id]);
                if (!isEval && a.selectedCriteria && (a.selectedCriteria[q.id] || []).length > 0) {
                    a.evaluatedQuestions = a.evaluatedQuestions || {};
                    a.evaluatedQuestions[q.id] = true;
                    const cScore = criterionTotal(criteria, a.selectedCriteria[q.id] || []);
                    a.scores = a.scores || {};
                    a.scores[q.id] = cScore;
                    isEval = true;
                }
                if (!isEval) {
                    showEvalNotice('Lütfen önce bu soru için öz değerlendirmenizi yapın.');
                    return;
                }

                const missing = [];
                questions.forEach((qu, i) => {
                    if (!a.evaluatedQuestions || !a.evaluatedQuestions[qu.id]) {
                        missing.push(i + 1);
                    }
                });

                if (missing.length > 0) {
                    showEvalNotice(`Tüm sorular değerlendirilmeden özet oluşturulamaz. Henüz değerlendirilmeyen: Soru ${missing.join(', ')}`);
                    a.evalQuestionIndex = missing[0] - 1;
                    saveState();
                    renderEval();
                    return;
                }

                a.status = 'completed';
                a.finished = true;
                state.reviewingEval = false;
                saveState();
                goToStep('summary');
            };
        }
    }
}

// 5. AŞAMA: ÇALIŞMA ÖZETİ EKRANI (100 Puan, Konu Analizi & Hedefli Eksikleri Çalış)
function renderSummary() {
    syncSharedHistoryOnly();
    if (!state.attempt) {
        goToStep('scope');
        return;
    }
    if (getAttemptIntegrityError(state.attempt)) {
        goToStep('eval', { replace: true });
        return;
    }

    const a = state.attempt;
    const targetRev = a.contentRevision || '1';
    if (loadedRevision !== targetRev) {
        loadData(targetRev, false).then(ok => {
            if (ok && state.currentStep === 'summary') renderSummary();
        });
        return;
    }
    const questions = getAttemptQuestions(a);
    if (questions.length !== a.ids.length || questions.length === 0) {
        goToStep('scope');
        return;
    }

    // Değerlendirme Modu Ayrımı: Yeni Ölçüt Temelli vs Eski 3 Seçenekli Kayıt
    const isLegacyEvaluation = (a.evaluationVersion !== 2 && a.evaluations && Object.keys(a.evaluations).length > 0 && (!a.criteriaMap || Object.keys(a.selectedCriteria || {}).length === 0));

    // Eksik değerlendirilmiş provayı özete geçirme
    const isQuestionEvaluated = (qu) => {
        if (a.evaluatedQuestions && a.evaluatedQuestions[qu.id]) return true;
        if (a.finished === true || a.status === 'completed') return true;
        if (a.scores && a.scores[qu.id] !== undefined && a.scores[qu.id] !== null) return true;
        return false;
    };
    const unevaluated = questions.filter(qu => !isQuestionEvaluated(qu));
    if (unevaluated.length > 0 && !isLegacyEvaluation) {
        a.evalQuestionIndex = questions.findIndex(qu => !isQuestionEvaluated(qu));
        goToStep('eval');
        return;
    }

    let totalScore = 0;
    let fullyCorrectCount = 0;
    let partialCount = 0;
    let zeroCount = 0;

    if (isLegacyEvaluation) {
        // Eski kayıt uyumluluğu: Eski puanlama motorunu koru
        questions.forEach(q => {
            const ev = a.evaluations[q.id];
            const p = a.questionPoints?.[q.id] || 15;
            if (ev === 'tam') {
                totalScore += p;
                fullyCorrectCount++;
            } else if (ev === 'kismen') {
                totalScore += getPartialScore(p);
                partialCount++;
            } else {
                zeroCount++;
            }
        });
    } else {
        // Yeni Ölçüt Temelli Değerlendirme
        ensureAttemptCriteriaMap(a);
        questions.forEach(q => {
            const qScore = getQuestionScore(q.id, a);
            const qTarget = a.questionPoints?.[q.id] || 15;
            totalScore += qScore;
            if (qScore === qTarget) {
                fullyCorrectCount++;
            } else if (qScore > 0) {
                partialCount++;
            } else {
                zeroCount++;
            }
        });
    }

    a.score = totalScore;
    saveState();

    // V8.9.1: Evrensel Rozetler ve Karne Özeti Kaydı
    if ((a.finished || a.status === 'completed') && typeof window.unlockBadge === 'function') {
        if (totalScore >= 85) {
            window.unlockBadge('badge_bilim_ustasi');
        }
        if (totalScore >= 100) {
            window.unlockBadge('badge_newton');
        }
        if (totalScore >= 500) {
            window.unlockBadge('badge_efsane');
            window.unlockBadge('badge_fenup_efsanesi');
        }
    }
    const summaryOutcomes = DATA?.allOutcomes || DATA?.outcomes || [];
    const missingOutcomesList = questions
        .filter(q => (getQuestionScore(q.id, a) < (a.questionPoints?.[q.id] || 15)))
        .map(q => {
            const outcomeObj = summaryOutcomes.find(o => o.id === q.outcome_id);
            let title = outcomeObj ? (outcomeObj.short_title || outcomeObj.title) : (q.outcome_title || q.title);
            if (q.outcome_id === 'FB.7.1.1' || title === 'İki proje') {
                title = 'Uzay Araştırmaları';
            }
            return `${q.outcome_id}: ${title}`;
        });
    try {
        const summaryData = {
            score: totalScore,
            completed: !!(a.finished || a.status === 'completed'),
            maxScore: 100,
            grade: String(getActiveGrade()), term: '1', examNum: String(getActiveExamNumber()), scenario: 'Senaryo '+getActiveScenarioNumber(), scenarioId:'senaryo-'+getActiveScenarioNumber(),
            percent: totalScore,
            missingOutcomes: missingOutcomesList,
            date: new Date().toLocaleDateString('tr-TR')
        };
        examLocal.setItem('fenupx_last_exam_summary', JSON.stringify(summaryData));
    } catch (_) {}

    // Eksik Ölçütler ve Kart Eşleştirmesi (Hedefli Tekrar)
    const missedCardMap = {};
    if (!isLegacyEvaluation) {
        questions.forEach(q => {
            const criteria = a.criteriaMap?.[q.id] || [];
            const selIds = a.selectedCriteria?.[q.id] || [];
            const qScore = getQuestionScore(q.id, a);
            const isZero = (qScore === 0 || a.questionStatuses?.[q.id] === 'zero' || a.questionStatuses?.[q.id] === 'empty' || a.questionStatuses?.[q.id] === 'incorrect');

            // Sıfır puan veya boş bırakılan sorular için soruyla ilişkili tüm kartları ekle
            if (isZero && Array.isArray(q.return_card_ids)) {
                q.return_card_ids.forEach(cid => {
                    const card = CARDS.find(cardItem => cardItem.id === cid);
                    if (!card) return;
                    if (!missedCardMap[cid]) {
                        missedCardMap[cid] = {
                            card,
                            criteriaTexts: []
                        };
                    }
                });
            }

            // Kısmen yapılan veya eksik kalan kriterlerin çalışma kartlarını ekle
            criteria.forEach(c => {
                if (!selIds.includes(c.id)) {
                    (c.return_card_ids || []).forEach(cid => {
                        const card = CARDS.find(cardItem => cardItem.id === cid);
                        if (!card) return;
                        if (!missedCardMap[cid]) {
                            missedCardMap[cid] = {
                                card,
                                criteriaTexts: []
                            };
                        }
                        missedCardMap[cid].criteriaTexts.push(c.text);
                    });
                }
            });
        });
    } else {
        // Eski kayıt uyumluluğu
        questions.filter(q => a.evaluations[q.id] !== 'tam').forEach(q => {
            (q.return_card_ids || []).forEach(cid => {
                const card = CARDS.find(cardItem => cardItem.id === cid);
                if (card && !missedCardMap[cid]) {
                    missedCardMap[cid] = {
                        card,
                        criteriaTexts: []
                    };
                }
            });
        });
    }

    // Müfredat sırasına göre tekilleştirilmiş kart dizisi
    const sortedMissedCards = CARDS.filter(c => !!missedCardMap[c.id]).map(c => missedCardMap[c.id]);

    // V8.9.9: Prova sonucunu Çalışmalarım geçmişine kaydet
    try {
        const historyId = a.routeKey || ('attempt_' + (a.scenarioId || 'sc') + '_' + (a.completedAt || Date.now()));
        const alreadySaved = getExamAttemptsHistory().some(record => record.id === historyId);
        if ((a.finished || a.status === 'completed') && (!a.historySaved || !alreadySaved)) {
            const scNum = a.scenarioNumber || getActiveScenarioNumber();
            const scTitle = formatScenarioTitle(scNum);
            const missedCardsList = sortedMissedCards.map(item => ({
                id: item.card?.id,
                title: item.card?.title,
                outcome_id: item.card?.outcome_id
            }));

            const attemptGrade = a.grade || revisionToGrade(a.contentRevision, getActiveGrade());
            const attemptRecord = {
                id: historyId,
                timestamp: Date.now(),
                date: new Date().toLocaleDateString('tr-TR'),
                grade: String(attemptGrade),
                term: '1',
                examNum: String(a.examNumber || 1),
                scenario: scTitle,
                scenarioId: a.scenarioId || `senaryo-${scNum}`,
                status: 'completed',
                score: totalScore,
                maxScore: 100,
                evaluationType: 'Öz değerlendirme',
                missingOutcomes: missingOutcomesList,
                missedCards: missedCardsList
            };
            if (saveState() && saveExamAttemptToHistory(attemptRecord)) {
                a.historySaved = true;
                saveState();
            }
        }
    } catch (e) {
        console.warn('Prova geçmişi kaydetme hatası:', e);
    }

    // Hero Skor Alanı
    const scoreValEl = $('summary-total-score');
    if (scoreValEl) {
        scoreValEl.innerHTML = `${totalScore} <span style="font-size: 0.5em; color: #94a3b8; font-weight: 500;">/ 100</span>`;
    }

    const scoreSubEl = $('summary-score-sub');
    if (scoreSubEl) {
        const scNum = a.scenarioNumber || getActiveScenarioNumber();
        const attemptGrade = a.grade || revisionToGrade(a.contentRevision, getActiveGrade());
        let msg = `${attemptGrade}. Sınıf · ${examScopeLabel(a.examNumber || 1)} (${formatScenarioTitle(scNum)})`;
        if (sortedMissedCards.length === 0 || totalScore === 100) {
            msg = 'Tebrikler! Bu provada tüm bilimsel ölçütleri karşıladığını belirttin.';
        } else if (totalScore >= 80) {
            msg = 'Çok iyi ilerledin! Hızlı Tekrar veya Kapsamlı Hazırlık ile eksiklerini tamamlayabilirsin.';
        } else if (totalScore >= 60) {
            msg = 'İyi bir prova! Eksik öğrenme çıktılarını Hızlı Tekrar veya Kapsamlı Hazırlık ile güçlendirebilirsin.';
        } else {
            msg = 'Provayı tamamladın. Hızlı Tekrar veya Kapsamlı Hazırlık ile eksik olduğun öğrenme çıktılarını pekiştirebilirsin.';
        }
        scoreSubEl.textContent = storageOK && a.historySaved ? msg : `Bu sonuç bu sekmede duruyor, henüz kalıcı olarak kaydedilmedi. ${msg}`;
    }

    const tamEl = $('summary-tam-count');
    if (tamEl) tamEl.textContent = fullyCorrectCount;
    const kismenEl = $('summary-kismen-count');
    if (kismenEl) kismenEl.textContent = partialCount;
    const yapamadimEl = $('summary-yapamadim-count');
    if (yapamadimEl) yapamadimEl.textContent = zeroCount;

    // V8.4 Boş ve Yapamadım (Sıfır Puan) Sayıları
    let emptyCount = 0;
    let incorrectCount = 0;
    questions.forEach(q => {
        const st = a.questionStatuses?.[q.id];
        if (!hasPracticeAnswer(q.id, a)) emptyCount++;
        if (st === 'incorrect') incorrectCount++;
    });

    const emptyPill = $('summary-empty-pill');
    const emptyCountEl = $('summary-empty-count');
    if (emptyCountEl) emptyCountEl.textContent = emptyCount;
    if (emptyPill) {
        emptyPill.style.display = emptyCount > 0 ? 'inline-flex' : 'none';
    }

    const incorrectPill = $('summary-incorrect-pill');
    const incorrectCountEl = $('summary-incorrect-count');
    if (incorrectCountEl) incorrectCountEl.textContent = incorrectCount;
    if (incorrectPill) {
        incorrectPill.style.display = incorrectCount > 0 ? 'inline-flex' : 'none';
    }

    // Konu Bazlı Başarı Analizi
    const goodListEl = $('summary-good-topics-list');
    const needsReviewListEl = $('summary-needs-review-list');
    const allOutcomes = DATA.allOutcomes || DATA.outcomes || [];

    if (goodListEl && needsReviewListEl && allOutcomes.length > 0) {
        goodListEl.innerHTML = '';
        needsReviewListEl.innerHTML = '';

        allOutcomes.forEach(outcome => {
            const outcomeQs = questions.filter(q => q.outcome_id === outcome.id);
            if (outcomeQs.length === 0) return;

            let isOutcomeAllTam = false;
            let oPartialCount = 0;
            let oZeroCount = 0;

            if (isLegacyEvaluation) {
                isOutcomeAllTam = outcomeQs.every(q => a.evaluations[q.id] === 'tam');
                oPartialCount = outcomeQs.filter(q => a.evaluations[q.id] === 'kismen').length;
                oZeroCount = outcomeQs.filter(q => a.evaluations[q.id] === 'yapamadim').length;
            } else {
                isOutcomeAllTam = outcomeQs.every(q => {
                    const qScore = getQuestionScore(q.id, a);
                    const qTarget = a.questionPoints?.[q.id] || 15;
                    return qScore === qTarget;
                });
                outcomeQs.forEach(q => {
                    const qScore = getQuestionScore(q.id, a);
                    const qTarget = a.questionPoints?.[q.id] || 15;
                    if (qScore === 0) oZeroCount++;
                    else if (qScore < qTarget) oPartialCount++;
                });
            }

            if (isOutcomeAllTam) {
                const item = document.createElement('div');
                item.className = 'analysis-item success';
                item.innerHTML = `
                    <div class="analysis-item-head">
                        <span class="outcome-tag">${esc(outcome.id)}</span>
                        <strong>${esc(outcome.short_title)}</strong>
                    </div>
                    <p>${outcomeQs.length > 1 ? outcomeQs.length + ' sorunun tamamında' : 'Bu konudaki soruda'} tüm ölçütleri karşıladığını belirttin.</p>
                `;
                goodListEl.appendChild(item);
            } else {
                const item = document.createElement('div');
                item.className = 'analysis-item warning';
                item.innerHTML = `
                    <div class="analysis-item-head">
                        <span class="outcome-tag">${esc(outcome.id)}</span>
                        <strong>${esc(outcome.short_title)}</strong>
                    </div>
                    <p>
                        ${oZeroCount > 0 ? `<strong>${oZeroCount} soruda ölçüt işaretlenmedi.</strong> ` : ''}
                        ${oPartialCount > 0 ? `<span>${oPartialCount} soruda bazı ölçütler eksik kaldı.</span>` : ''}
                    </p>
                `;
                needsReviewListEl.appendChild(item);
            }
        });

        if (goodListEl.children.length === 0) {
            goodListEl.innerHTML = '<p class="exam-body-note">Bu provada henüz tam başarı sağlanan öğrenme çıktısı bulunmuyor. Hızlı Tekrar veya Kapsamlı Hazırlık bölümüne dönerek çalışmanı pekiştirebilirsin.</p>';
        }
        if (needsReviewListEl.children.length === 0) {
            needsReviewListEl.innerHTML = '<p class="exam-body-note" style="color:#2dd4bf;"><i class="fas fa-star"></i> Tebrikler! Bu provada tüm konularda ölçütleri karşıladığını belirttin.</p>';
        }
    }

    const returnCardsContainer = $('summary-return-cards-container');
    const needsStudyBox = $('summary-needs-study-box');
    const btnStudyMissed = $('btn-summary-study-missed');
    const btnNewPractice = $('btn-summary-new-practice');
    const missedOutcomes = allOutcomes.filter(outcome => questions.some(q => q.outcome_id === outcome.id &&
        (isLegacyEvaluation ? a.evaluations[q.id] !== 'tam' : getQuestionScore(q.id, a) < (a.questionPoints?.[q.id] || 15))));

    if (returnCardsContainer && needsStudyBox) {
        const heading = needsStudyBox.querySelector('.needs-study-header h4');
        const hint = needsStudyBox.querySelector('.needs-study-header p');
        if (heading) heading.textContent = 'Eksiklerini Tamamla';
        if (hint) hint.textContent = 'Her öğrenme çıktısı için çalışma biçimini seç.';
        if (missedOutcomes.length === 0) {
            needsStudyBox.style.display = 'block';
            returnCardsContainer.innerHTML = `
                <div class="eval-all-perfect-box">
                    <i class="fas fa-trophy"></i>
                    <div>
                        <strong>Tebrikler! Eksiksiz Başarı!</strong>
                        <p>Öz değerlendirmende bu provadaki tüm ölçütleri karşıladığını belirttin.</p>
                    </div>
                </div>
            `;
            if (btnStudyMissed) btnStudyMissed.style.display = 'none';
            if (btnNewPractice) {
                btnNewPractice.className = 'exam-btn exam-btn-primary';
            }
        } else {
            needsStudyBox.style.display = 'block';
            if (btnStudyMissed) {
                btnStudyMissed.style.display = 'inline-flex';
                btnStudyMissed.className = 'exam-btn exam-btn-primary summary-primary-btn';
                btnStudyMissed.textContent = `Eksiklerimi Çalış (${missedOutcomes.length} Öğrenme Çıktısı)`;
            }
            if (btnNewPractice) {
                btnNewPractice.className = 'exam-btn exam-btn-secondary';
            }

            returnCardsContainer.replaceChildren(...missedOutcomes.map(outcome => {
                const row = document.createElement('article');
                row.className = 'exam-review-outcome';
                const title = document.createElement('h5');
                title.textContent = `${outcome.id} · ${outcome.short_title || outcome.title}`;
                row.append(title, createStudyDepthChoices(outcome.id, 'summary'));
                return row;
            }));
        }
    }

    // Alt Eylem Butonları
    const btnToChoice = $('btn-summary-to-choice');
    if (btnToChoice) {
        btnToChoice.onclick = () => backStep('choice');
    }

    const btnReviewEval = $('btn-summary-review-eval');
    if (btnReviewEval) {
        btnReviewEval.onclick = () => {
            state.reviewingEval = true;
            state.attempt.evalQuestionIndex = 0;
            saveState();
            goToStep('eval');
        };
    }

    if (btnStudyMissed) {
        btnStudyMissed.onclick = () => {
            needsStudyBox?.scrollIntoView({ block: 'nearest' });
            returnCardsContainer?.querySelector('button')?.focus({ preventScroll: true });
        };
    }

    // Eski Kayıtlar İçin "Ölçütlerle Yeniden Değerlendir" Butonu
    let btnReEval = $('btn-summary-re-evaluate');
    if (isLegacyEvaluation) {
        if (!btnReEval) {
            const actionsToolbar = document.querySelector('.summary-actions-toolbar');
            if (actionsToolbar) {
                btnReEval = document.createElement('button');
                btnReEval.type = 'button';
                btnReEval.id = 'btn-summary-re-evaluate';
                btnReEval.className = 'exam-btn-secondary';
                btnReEval.innerHTML = '<i class="fas fa-tasks"></i> <span>Ölçütlerle Yeniden Değerlendir</span>';
                actionsToolbar.insertBefore(btnReEval, actionsToolbar.firstChild);
            }
        }
        if (btnReEval) {
            btnReEval.style.display = 'inline-flex';
            btnReEval.onclick = () => {
                if (confirm('Sorular ve cevapların korunarak yeni ölçüt temelli değerlendirme ekranına geçilecek. Devam etmek istiyor musun?')) {
                    reEvaluateWithCriteria();
                }
            };
        }
    } else {
        if (btnReEval) btnReEval.style.display = 'none';
    }

    if (btnNewPractice) {
        btnNewPractice.onclick = async () => {
            const activeRev = getActiveContentRevision();
            if (loadedRevision !== activeRev) {
                const ok = await loadData(activeRev);
                if (!ok) return;
            }
            setupPracticeNewMode = true;
            goToStep('practice');
        };
    }
}

// --- YAZDIRMA VE KÂĞITTA ÇÖZÜM FORMATI (Print / PDF Sheet Preview & Vector PDF Download) ---
let lastPrintTriggerElement = null;
let currentPrintMode = 'blank'; // 'blank' | 'answers'
let lastPrintedAttemptId = null;
let pdfMakePromise = null;
let examHandwritingPromise;
const examHandwritingFile = 'Kalam-Regular.ttf';

function loadExamHandwriting() {
    if (!examHandwritingPromise) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        examHandwritingPromise = fetch('assets/fonts/kalam/' + examHandwritingFile, {
            signal: controller.signal
        }).then(response => {
            if (!response.ok) throw new Error('Yazı tipi yüklenemedi.');
            return response.blob();
        }).then(blob => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        })).catch(() => {
            examHandwritingPromise = null;
            const error = new Error('Öğretmen PDF yazı tipi yüklenemedi.');
            error.code = 'EXAM_FONT_LOAD';
            throw error;
        }).finally(() => clearTimeout(timeout));
    }
    return examHandwritingPromise;
}

/**
 * V8.5: Fen kilit kavramlarını kalın (<strong>) vurgulayan ve güvenli kaçış sağlayan yardımcı fonksiyon
 */
export function formatSampleAnswerWithHighlights(rawText) {
    if (!rawText) return '';
    let text = esc(rawText);
    const keyTerms = [
        'bilimsel inceleme', 'uzaya taşır', 'uzay çalışmaları', 'araştırma merkezi', 'gözlemler',
        'astronotların', 'astronot', 'haberleşme', 'yayın', 'iletişim', 'yer gözlem', 'yeryüzü görüntüleme',
        'afet alanı', 'ışık yılı', 'mesafe birimi', 'zaman birimi', 'bulutsu', 'nebula',
        'kütle çekim kuvveti', 'kütle çekim', 'ön yıldız', 'protostar', 'kırmızı dev', 'gezegenimsi bulutsu',
        'yıldız', 'kara delik', 'kütle', 'ağırlık', 'değişmeyen madde', 'yer çekimi kuvveti',
        'yer çekimi', 'dinamometre', 'eşit kollu terazi', 'kinetik enerji', 'hareket enerjisi', 'potansiyel enerji',
        'çekim potansiyel enerjisi', 'çekim potansiyel', 'esneklik potansiyel enerjisi', 'esneklik potansiyel',
        'fiziksel anlamda iş', 'fiziksel iş', 'kuvvet', 'alınan yol', 'aynı doğrultuda', 'enerji aktarımı',
        'sürat', 'yükseklik', 'sürtünme kuvveti', 'sürtünme', 'hava direnci', 'su direnci', 'ısı enerjisi',
        'sonda', 'roket', 'uzay istasyonu', 'teleskop', 'Hubble', 'TÜRKSAT 6A', 'İMECE', 'ışık kirliliği',
        'gözlemevi', 'rasathane', 'uzay kirliliği', 'insan yapımı', 'enkaz', 'gök taşı', 'doğal kökenli',
        'uydu parçası', 'yapay uydu', 'uydu', 'doğal uydu', 'büyük kütleli', 'küçük kütleli', 'başlangıç kütlesi',
        'süpernova patlaması', 'süpernova', 'nötron yıldızı', 'pulsar', 'beyaz cüce', 'siyah cüce',
        'Andromeda Galaksisi', 'Andromeda', 'Proxima Centauri', 'Kutup Yıldızı',
        'galaksi', 'samanyolu', 'elips', 'sarmal', 'düzensiz',
        'evren', 'uzay', 'hücre', 'çekirdek', 'sitoplazma', 'hücre zarı', 'mitokondri', 'kloroplast',
        'ribozom', 'koful', 'golgi', 'lizozom', 'sentrozom', 'endoplazmik retikulum',
        'çarpışma riski', 'çarpışma', 'yörünge', 'görev sonu', 'atmosfer', 'uzaklaştırma', 'yakalama',
        'manevra', 'robot kol', 'hasar riski', 'Güneş Sistemi', 'Güneş', 'Dünya', 'Ay', 'değişken',
        'bağımsız değişken', 'bağımlı değişken', 'kontrol edilen değişken', 'sabit değişken', 'iş yapar', 'iş',
        'mekanik enerji', 'joule', 'takoz', 'sarmal yay', 'yay', 'kum havuzu', 'yüzey sıcaklığı', 'ışıma enerjisi', 'yaşam süresi',
        'iç gezegenler', 'iç gezegen', 'karasal', 'dış gezegenler', 'dış gezegen', 'gazsal', 'meteor', 'meteorit', 'asteroit kuşağı', 'asteroit',
        'Güneş tutulması', 'Ay tutulması', 'yeni ay evresi', 'yeni ay', 'dolunay evresi', 'dolunay', 'tam gölge', '5°',
        'bileşke kuvvet', 'net kuvvet', 'dengelenmiş kuvvetler', 'dengelenmiş', 'dengelenmemiş kuvvetler', 'dengelenmemiş', 'dengeleyici kuvvet',
        'uygulama noktası', 'doğrultu', 'yön', 'büyüklük', 'şiddet', 'Newton', 'sabit sürat', 'yer değiştirme', 'hız', 'm/s', 'km/h',
        'eşeyli üreme', 'eşeysiz üreme', 'döllenme', 'zigot', 'embriyo', 'kalıtsal çeşitlilik', 'bölünerek üreme', 'tomurcuklanma', 'vejetatif üreme', 'rejenerasyon', 'yenilenme',
        'Güneş lekeleri', 'dönme hareketi', 'dolanma hareketi', 'saat yönünün tersi', 'ana evre', 'ara evre', 'ilk dördün', 'son dördün', 'hilal', 'şişkin ay', 'hep aynı yüzü', 'esnek cisim', 'esneklik sınırı', 'kalıcı bozulma', 'bölme sayısı', 'ince yay', 'kalın yay', 'hassas ölçüm'
    ];
    keyTerms.sort((a, b) => b.length - a.length);

    const tokens = [];
    keyTerms.forEach(term => {
        const regex = new RegExp(`(^|[^\\p{L}\\p{N}_])(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}\\p{N}_])`, 'giu');
        text = text.replace(regex, (_match, prefix, match) => {
            const token = `___KEYTERM_${tokens.length}___`;
            tokens.push(`<strong>${match}</strong>`);
            return prefix + token;
        });
    });
    tokens.forEach((tokenHtml, idx) => {
        text = text.replace(`___KEYTERM_${idx}___`, tokenHtml);
    });
    return text;
}

function loadPdfMake() {
    if (typeof window !== 'undefined' && window.pdfMake && window.pdfMake.vfs) {
        return Promise.resolve(window.pdfMake);
    }
    if (pdfMakePromise) return pdfMakePromise;
    const load = new Promise((resolve, reject) => {
        const script1 = document.createElement('script');
        script1.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/pdfmake.min.js';
        script1.crossOrigin = 'anonymous';
        script1.onload = () => {
            const script2 = document.createElement('script');
            script2.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/vfs_fonts.js';
            script2.crossOrigin = 'anonymous';
            script2.onload = () => {
                if (window.pdfMake && window.pdfMake.vfs) {
                    resolve(window.pdfMake);
                } else {
                    reject(new Error('pdfMake veya vfs_fonts yüklenemedi.'));
                }
            };
            script2.onerror = () => {
                pdfMakePromise = null;
                reject(new Error('vfs_fonts yüklenemedi.'));
            };
            document.head.appendChild(script2);
        };
        script1.onerror = () => {
            pdfMakePromise = null;
            reject(new Error('pdfMake yüklenemedi.'));
        };
        document.head.appendChild(script1);
    });
    pdfMakePromise = withPdfDeadline(load, 20000, 'PDF bileşenleri yüklenemedi.').catch(error => {
        pdfMakePromise = null;
        throw error;
    });
    return pdfMakePromise;
}

function withPdfDeadline(task, milliseconds, message) {
    let timeout;
    const expiry = new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error(message)), milliseconds);
    });
    return Promise.race([task, expiry]).finally(() => clearTimeout(timeout));
}

function renderImageElementToDataUrl(img, maxWidth, maxHeight) {
    let w = img.naturalWidth || 400;
    let h = img.naturalHeight || 300;
    if (!w || !h) return null;
    const ratio = Math.min(maxWidth / w, maxHeight / h, 1);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { dataUrl: canvas.toDataURL('image/png', 0.95), width: w, height: h };
}

function decodeBlobToDataUrl(blob, maxWidth, maxHeight, timeoutMs) {
    return new Promise((resolve) => {
        if (!blob || blob.size === 0 || typeof document === 'undefined') return resolve({ result: null, transient: false });
        const objUrl = URL.createObjectURL(blob);
        const img = new Image();
        let settled = false;
        const done = val => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            img.onload = img.onerror = null;
            try { URL.revokeObjectURL(objUrl); } catch (_) {}
            resolve(val);
        };
        const timer = setTimeout(() => done({ result: null, transient: true }), Math.max(1000, timeoutMs));
        img.onload = () => {
            try {
                const rendered = renderImageElementToDataUrl(img, maxWidth, maxHeight);
                done({ result: rendered, transient: false });
            } catch (_) {
                done({ result: null, transient: false });
            }
        };
        img.onerror = () => done({ result: null, transient: false });
        img.src = objUrl;
    });
}

async function imageToDataUrl(src, maxWidth = 480, maxHeight = 360, options = {}) {
    if (!src || typeof document === 'undefined') return null;
    const externalSignal = options.signal || null;
    if (externalSignal?.aborted) return null;
    const maxAttempts = Math.max(1, options.maxAttempts || 3);
    const timeoutsMs = options.timeoutsMs || [8000, 10000, 12000];
    const backoffsMs = options.backoffsMs || [300, 700];

    for (let attemptIdx = 0; attemptIdx < maxAttempts; attemptIdx++) {
        if (externalSignal?.aborted) return null;
        const budget = timeoutsMs[Math.min(attemptIdx, timeoutsMs.length - 1)] || 10000;
        const deadline = Date.now() + budget;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const onExternalAbort = () => { try { controller?.abort(); } catch (_) {} };
        if (externalSignal && controller) {
            if (externalSignal.aborted) { controller.abort(); return null; }
            externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }
        const attemptTimer = setTimeout(() => { try { controller?.abort(); } catch (_) {} }, budget);
        let permanentFailure = false;
        try {
            const res = await fetch(src, { cache: 'default', signal: controller?.signal });
            if (!res.ok) {
                if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
                    permanentFailure = true;
                }
            } else {
                const blob = await res.blob();
                if (externalSignal?.aborted) return null;
                const remaining = deadline - Date.now();
                if (remaining > 0) {
                    const decoded = await decodeBlobToDataUrl(blob, maxWidth, maxHeight, remaining);
                    if (externalSignal?.aborted) return null;
                    if (decoded?.result?.dataUrl) return decoded.result;
                    if (!decoded?.transient) permanentFailure = true;
                }
            }
        } catch (_) {
            if (externalSignal?.aborted) return null;
            // AbortError (headers or body stall timeout) or transient network error -> retry
        } finally {
            clearTimeout(attemptTimer);
            if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
        }
        if (externalSignal?.aborted || permanentFailure || attemptIdx === maxAttempts - 1) break;
        const waitMs = backoffsMs[Math.min(attemptIdx, backoffsMs.length - 1)] || 400;
        await new Promise(r => setTimeout(r, waitMs));
    }
    return null;
}

function ruledAnswerPdf(count, inset = 0) {
    return {
        table: {
            widths: ['*'],
            body: Array.from({ length: count }, () => [
                { text: ' ', height: 14, border: [false, false, false, true], borderColor: ['#fff', '#fff', '#fff', '#94a3b8'] }
            ])
        },
        layout: {
            hLineWidth: () => 0.5, vLineWidth: () => 0,
            paddingLeft: () => 0, paddingRight: () => 0,
            paddingTop: () => 0, paddingBottom: () => 0
        },
        margin: [inset, 0, 0, 6]
    };
}

function partSpacePdf(part, question, index) {
    const { rows, drawing, drawingHeight, text } = oyssAnswerSpace(part, question, index);
    if (!drawing) return ruledAnswerPdf(Math.max(2, rows), 8);
    const box = { canvas: [{ type: 'rect', x: 0, y: 0, w: 485, h: drawingHeight, lineWidth: 0.6, lineColor: '#94a3b8' }], margin: [8, 0, 0, 6] };
    return text && rows ? { stack: [box, ruledAnswerPdf(rows, 8)] } : box;
}

function partSpacePrint(prompt, part, index, question) {
    const { rows, drawing, drawingHeight, text } = oyssAnswerSpace(part, question, index);
    return `<section class="oyss-print-part">${prompt}
        <div data-print-part-solution="${index}"></div>
        <div class="print-blank-lines" aria-hidden="true">${drawing
            ? `<div class="oyss-print-drawing" style="height:${drawingHeight + 15}px"></div>${text ? '<div class="print-line"></div>'.repeat(rows) : ''}`
            : '<div class="print-line"></div>'.repeat(Math.max(2, rows))}</div>
    </section>`;
}

async function generateExamPdfBlob(questions, attempt, mode = 'blank', options = {}) {
    const signal = options.signal || null;
    if (signal?.aborted) {
        const err = new Error('PDF işlemi iptal edildi.');
        err.code = 'EXAM_PDF_CANCELLED';
        throw err;
    }
    const snapshotMissing = isModernOyssAttempt(attempt) && (!Array.isArray(attempt.questionSnapshot) ||
        attempt.questionSnapshot.length !== attempt.ids?.length ||
        attempt.questionSnapshot.some((q,i)=>q?.id!==attempt.ids[i]));
    const integrityErr = snapshotMissing ? 'Kayıtlı özgün soru görüntüsü eksik; PDF yeniden üretilemez.' : getAttemptIntegrityError(attempt);
    if (integrityErr) {
        const err = new Error(integrityErr);
        err.code = 'EXAM_INTEGRITY_BLOCKED';
        throw err;
    }
    const assetBase = ASSET_BASE;
    const pdfMake = await loadPdfMake();
    if (signal?.aborted) { const e = new Error('PDF işlemi iptal edildi.'); e.code = 'EXAM_PDF_CANCELLED'; throw e; }
    const scNum = attempt.scenarioNumber || getActiveScenarioNumber();
    const pointsMap = attempt.questionPoints || calculateQuestionPoints(questions, SCORING_POLICY.targetTotal);
    const isAnswers = (mode === 'answers');
    const isOyss = isModernOyssAttempt(attempt);
    const exactGrade7 = Boolean(attempt.oyssVersion) || isRecordedQuestionPool(attempt.questionPoolVersion);
    const teacherHandwriting = isAnswers && (exactGrade7 || getActiveGrade() === '6');
    const handwritingData = teacherHandwriting ? await loadExamHandwriting() : null;
    if (signal?.aborted) { const e = new Error('PDF işlemi iptal edildi.'); e.code = 'EXAM_PDF_CANCELLED'; throw e; }

    const logoPromise = imageToDataUrl('fenupx-logo.png', 40, 40, { maxAttempts: 2, timeoutsMs: [8000, 10000], signal }).catch(() => null);
    const failedAssets = [];

    const loadQuestionVisual = async (q, visual) => {
        if (visual?.kind === 'gallery' && Array.isArray(visual.items) && visual.items.length > 0) {
            try {
                const itemVisuals = await Promise.all(visual.items.map(async it => {
                    const url = (it.assetBase || visual.assetBase || q.assetBase || assetBase) + (it.print_asset || it.asset);
                    const img = await imageToDataUrl(url, 180, 130, { signal });
                    if (!img && !signal?.aborted) failedAssets.push(url);
                    return img ? { ...img, label: it.label || '' } : null;
                }));
                return { kind: 'gallery', items: itemVisuals };
            } catch (_) {
                return null;
            }
        }
        if (visual?.asset) {
            try {
                const chosen = visual.print_asset || visual.asset;
                const chosenBase = visual.assetBase || q.assetBase || assetBase;
                const url = chosenBase + chosen;
                const img = await imageToDataUrl(url, (exactGrade7 || getActiveGrade() === '6') ? 410 : 260, (exactGrade7 || getActiveGrade() === '6') ? 210 : 180, { signal });
                if (!img && !signal?.aborted) failedAssets.push(url);
                return img;
            } catch (_) {
                return null;
            }
        }
        return null;
    };
    const questionVisual = q => !isOyss && isAnswers && q.answer_visual ? q.answer_visual : q.visual;
    const [logoObj, visuals, solutionVisuals] = await Promise.all([
        logoPromise,
        Promise.all(questions.map(q => loadQuestionVisual(q, questionVisual(q)))),
        isOyss && isAnswers ? Promise.all(questions.map(q => loadQuestionVisual(q, q.answer_visual))) : []
    ]);
    if (signal?.aborted) { const e = new Error('PDF işlemi iptal edildi.'); e.code = 'EXAM_PDF_CANCELLED'; throw e; }
    const missingVisual = (visual, loaded) => visual?.kind === 'gallery'
        ? !loaded || !Array.isArray(loaded.items) || loaded.items.some(item => !item?.dataUrl)
        : visual?.asset && !loaded;
    if (questions.some((q, i) => missingVisual(questionVisual(q), visuals[i]) ||
        (isOyss && isAnswers && missingVisual(q.answer_visual, solutionVisuals[i])))) {
        const uniqueFailed = [...new Set(failedAssets)];
        const error = new Error(`Soru görseli yüklenemedi; eksik PDF oluşturulmadı.${uniqueFailed.length ? ' (' + uniqueFailed.map(u => u.split('/').pop()).join(', ') + ')' : ''}`);
        error.code = 'EXAM_IMAGE_LOAD';
        error.failedAssets = uniqueFailed;
        throw error;
    }

    const docContent = [];

    // 1. Üst Bilgi ve Başlık
    const headerCols = [];
    if (logoObj && logoObj.dataUrl) {
        headerCols.push({
            image: logoObj.dataUrl,
            width: 36,
            height: 36,
            margin: [0, 0, 10, 0]
        });
    }
    const pdfGrade = attempt.grade || revisionToGrade(attempt.contentRevision, getActiveGrade());
    const pdfText = value => String(pdfGrade) === '7'
        ? String(value).replace(/[ 	]*→[ 	]*/g, ', ardından ')
        : value;
    headerCols.push({
        stack: [
            { text: isAnswers ? 'FenUp X — Örnek Cevap Anahtarı & Çözüm Rehberi' : 'FenUp X — Fen Bilimleri Yazılı Provası', fontSize: 13, bold: true, color: '#000000' },
            { text: isAnswers ? `${pdfGrade}. Sınıf ${examScopeLabel(attempt.examNumber || 1)} Örnek Cevap Anahtarı (${formatScenarioTitle(scNum)})` : `${pdfGrade}. Sınıf ${examScopeLabel(attempt.examNumber || 1)} Provası (${formatScenarioTitle(scNum)})`, fontSize: 9.5, color: '#000000', margin: [0, 2, 0, 0] }
        ]
    });

    docContent.push({
        columns: headerCols,
        margin: [0, 0, 0, 8]
    });

    // 2. Öğrenci Künyesi (5 Sütunlu Kompakt Tablo)
    docContent.push({
        table: {
            widths: ['32%', '17%', '17%', '17%', '17%'],
            body: [
                [
                    { text: 'Adı Soyadı: ...................................', fontSize: 8.5, bold: true, color: '#000000' },
                    { text: 'Sınıf / Şube: ..........', fontSize: 8.5, bold: true, color: '#000000' },
                    { text: 'Okul No: ..........', fontSize: 8.5, bold: true, color: '#000000' },
                    { text: 'Tarih: ...../...../202...', fontSize: 8.5, bold: true, color: '#000000' },
                    { text: 'Puan: ...... / 100', fontSize: 8.5, bold: true, color: '#000000', alignment: 'center' }
                ]
            ]
        },
        layout: {
            hLineWidth: () => 0.75,
            vLineWidth: () => 0.75,
            hLineColor: () => '#cbd5e1',
            vLineColor: () => '#cbd5e1',
            fillColor: () => '#f8fafc',
            paddingLeft: () => 6,
            paddingRight: () => 6,
            paddingTop: () => 4,
            paddingBottom: () => 4
        },
        margin: [0, 0, 0, 6]
    });

    // 3. Kısa Yönerge (Ayrı kapak sayfası olmadan Soru 1 hemen ardından başlar)
    docContent.push({
        text: `Yönerge: Bu sınav ${formatScenarioTitle(scNum)} öğrenme çıktısı dağılımına uygun ${questions.length} açık uçlu sorudan oluşmaktadır. ${isOyss ? 'Soru puanları soru başlıklarında belirtilmiştir. Sınav toplam 100 puandır.' : 'Soru puanları soru köklerinin sonunda parantez içinde belirtilmiş olup sınav toplam 100 puandır.'} ${isAnswers ? 'Bu belgede örnek yanıtlar ve her soru için puanlama ölçütleri yer almaktadır.' : 'Cevaplarınızı ve fen bilimsel gerekçelerinizi soruların altındaki ayrılmış alanlara açıkça yazınız. Başarılar dileriz.'}`,
        fontSize: 7.6,
        italics: true,
        color: '#000000',
        margin: [0, 0, 0, 8]
    });

    const answerCell = answerText => ({
        table: { widths: ['*'], body: [[{
            text: teacherHandwriting ? pdfText(answerText).split(/(→)/).filter(Boolean).map(text => ({text, font: text === '→' ? 'Roboto' : 'Kalam'})) : [{text: pdfText(answerText), italics: true}],
            fontSize: teacherHandwriting ? 11 : 9.6, color: teacherHandwriting ? '#b12634' : '#dc2626',
            lineHeight: teacherHandwriting ? 1.15 : 1.4, border: [false, false, false, true],
            borderColor: ['#fff', '#fff', '#fff', '#cbd5e1'], fillColor: '#fffbfa', margin: [4,4,4,4]
        }]]}, layout: {hLineWidth: () => 0.5, vLineWidth: () => 0}, margin: [0,0,0,6]
    });
    const rubricPdf = (q, points) => {
        const criteria = attempt.criteriaMap?.[q.id] || exactAttemptCriteria(q, points);
        return { stack: [
            {text: 'Puanlama anahtarı ve kabul edilen ifadeler', fontSize: 9, bold: true, color: '#000000', margin: [0,1,0,2]},
            ...criteria.map(c => ({text: `${c.points} p · ${criterionDescription(c)}`, fontSize: 8.5, margin: [0,2,0,0]})),
            ...(q.accepted_alternatives ? [{text:q.accepted_alternatives, fontSize:8.5, italics:true, margin:[0,3,0,0]}] : [])
        ], margin: [0,1,0,4], unbreakable: true };
    };

    // 4. Sorular Akışı (Bölünmeyi engelleyen unbreakable soru blokları)
    questions.forEach((q, i) => {
        const qPoints = pointsMap[q.id] || 15;
        const lineCount = qPoints >= 20 ? 7 : (qPoints >= 15 ? 5 : 4);
        const qStack = [];
        const materials = [];

        // Soru Başlığı:
        qStack.push({
            text: isOyss || isAnswers ? `Soru ${i + 1}  [${qPoints} Puan]` : `Soru ${i + 1}`,
            fontSize: 10,
            bold: true,
            color: isAnswers ? '#dc2626' : '#0f172a',
            margin: [0, 0, 0, 2]
        });

        if (!isOyss) {
            // Soru Metni: Çok satırlı (a/b/c) köklerde gerçek LF satırlarını koru; puanı giriş sonuna ekle
            const stemLines = String(pdfText(q.stem) || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
            if (stemLines.length > 1) {
                qStack.push({
                    text: [
                        { text: stemLines[0] + ' ', fontSize: 9.1, color: '#000000', lineHeight: 1.25 },
                        { text: `(${qPoints} puan)`, fontSize: 9.1, bold: true, color: '#000000' }
                    ],
                    margin: [0, 0, 0, 2.5]
                });
                stemLines.slice(1).forEach((line, li) => {
                    qStack.push({
                        text: line,
                        fontSize: 9.0,
                        color: '#000000',
                        lineHeight: 1.25,
                        margin: [8, 1, 0, li === stemLines.length - 2 ? 4 : 1.5]
                    });
                });
            } else {
                qStack.push({
                    text: [
                        { text: pdfText(q.stem) + ' ', fontSize: 9.1, color: '#000000', lineHeight: 1.25 },
                        { text: `(${qPoints} puan)`, fontSize: 9.1, bold: true, color: '#000000' }
                    ],
                    margin: [0, 0, 0, 4]
                });
            }
        }

        // Varsa Tablo
        if (q.table && !(isOyss && q.table.visualEquivalent)) {
            const tHeaders = q.table.headers || q.table.columns || [];
            const tRows = q.table.rows || [];
            if (isOyss && q.table.caption) {
                materials.push({ text: pdfText(q.table.caption), fontSize: 8.5, bold: true, margin: [0, 1, 0, 1] });
            }
            materials.push({
                table: {
                    headerRows: 1,
                    widths: tHeaders.map(() => '*'),
                    body: [
                        tHeaders.map(h => ({ text: h, fontSize: 8.5, bold: true, alignment: 'center', fillColor: '#f1f5f9' })),
                        ...tRows.map(r => r.map(c => ({ text: pdfText(c), fontSize: 8.5, alignment: 'center' })))
                    ]
                },
                layout: {
                    hLineWidth: () => 0.5,
                    vLineWidth: () => 0.5,
                    hLineColor: () => '#cbd5e1',
                    vLineColor: () => '#cbd5e1',
                    paddingTop: () => 3,
                    paddingBottom: () => 3
                },
                margin: [0, 2, 0, 4]
            });
        }

        // Varsa Görsel (Galeri veya Tek Görsel)
        if (visuals[i]) {
            if (visuals[i].kind === 'gallery' && Array.isArray(visuals[i].items)) {
                const galleryCols = visuals[i].items.map(it => ({
                    stack: [
                        { image: it.dataUrl, width: Math.min(it.width || 130, 130), alignment: 'center' },
                        { text: it.label || '', fontSize: 8, alignment: 'center', color: '#000000', margin: [0, 2, 0, 0] }
                    ],
                    width: '*'
                }));
                materials.push({
                    columns: galleryCols,
                    columnGap: 10,
                    margin: [0, 2, 0, 4]
                });
            } else if (visuals[i].dataUrl) {
                materials.push({
                    image: visuals[i].dataUrl,
                    width: Math.min(visuals[i].width, q.visual?.print_width || ((exactGrade7 || getActiveGrade() === '6') ? 360 : 190)),
                    alignment: 'center',
                    margin: [0, 2, 0, 4]
                });
            }
        }
        if (q.visual?.html_card) {
            const rawHtml = String(q.visual.html_card);
            let renderedStructured = false;
            if (typeof DOMParser !== 'undefined' && /<table[\s>]/i.test(rawHtml)) {
                try {
                    const parsed = new DOMParser().parseFromString(rawHtml, 'text/html');
                    const tblEl = parsed.querySelector('table');
                    if (tblEl) {
                        const rows = Array.from(tblEl.querySelectorAll('tr')).map(tr =>
                            Array.from(tr.querySelectorAll('th, td')).map(cell => ({
                                text: pdfText(cell.textContent.replace(/\s+/g, ' ').trim()),
                                bold: cell.tagName === 'TH' || Boolean(cell.querySelector('strong, b')),
                                fontSize: 8.2,
                                color: '#000000',
                                fillColor: cell.tagName === 'TH' ? '#f1f5f9' : undefined,
                                alignment: cell.tagName === 'TH' ? 'center' : 'left'
                            }))
                        ).filter(r => r.length > 0);
                        if (rows.length > 0) {
                            const colCount = Math.max(...rows.map(r => r.length));
                            const normRows = rows.map(r => r.length === colCount ? r : [...r, ...Array(colCount - r.length).fill({ text: '', fontSize: 8.2 })]);
                            if (q.visual.title) {
                                materials.push({ text: pdfText(q.visual.title), fontSize: 8.6, bold: true, color: '#000000', margin: [0, 2, 0, 2] });
                            }
                            materials.push({
                                table: {
                                    headerRows: tblEl.querySelector('thead') ? 1 : 0,
                                    widths: Array(colCount).fill('*'),
                                    body: normRows
                                },
                                layout: {
                                    hLineWidth: () => 0.6, vLineWidth: () => 0.6,
                                    hLineColor: () => '#94a3b8', vLineColor: () => '#94a3b8',
                                    paddingTop: () => 3, paddingBottom: () => 3, paddingLeft: () => 4, paddingRight: () => 4
                                },
                                margin: [0, 1, 0, 5]
                            });
                            renderedStructured = true;
                        }
                    }
                } catch (_) {}
            }
            if (!renderedStructured && typeof DOMParser !== 'undefined' && /neutral-card/i.test(rawHtml)) {
                try {
                    const parsed = new DOMParser().parseFromString(rawHtml, 'text/html');
                    const cards = Array.from(parsed.querySelectorAll('.neutral-card'));
                    if (cards.length >= 2) {
                        if (q.visual.title) {
                            materials.push({ text: pdfText(q.visual.title), fontSize: 8.6, bold: true, color: '#000000', margin: [0, 2, 0, 2] });
                        }
                        materials.push({
                            table: {
                                widths: cards.map(() => '*'),
                                body: [cards.map(cardEl => {
                                    const heading = cardEl.querySelector('strong, h4, h3')?.textContent?.trim() || '';
                                    const bodyTxt = cardEl.textContent.replace(heading, '').replace(/\s+/g, ' ').trim();
                                    return {
                                        stack: [
                                            ...(heading ? [{ text: pdfText(heading), bold: true, fontSize: 8.3, color: '#000000', margin: [0, 0, 0, 2] }] : []),
                                            { text: pdfText(bodyTxt), fontSize: 8.1, color: '#000000', lineHeight: 1.25 }
                                        ],
                                        fillColor: '#f8fafc'
                                    };
                                })]
                            },
                            layout: {
                                hLineWidth: () => 0.6, vLineWidth: () => 0.6,
                                hLineColor: () => '#94a3b8', vLineColor: () => '#94a3b8',
                                paddingTop: () => 4, paddingBottom: () => 4, paddingLeft: () => 6, paddingRight: () => 6
                            },
                            margin: [0, 1, 0, 5]
                        });
                        renderedStructured = true;
                    }
                } catch (_) {}
            }
            if (!renderedStructured) {
                const plainCard = pdfText(rawHtml.replace(/<\/(tr|p|li|div|h\d)>/gi, '\n').replace(/<\/(td|th)>/gi, '  |  ').replace(/<[^>]+>/g, '').replace(/\n{2,}/g, '\n').trim());
                materials.push({
                    table: {
                        widths: ['*'],
                        body: [[{
                            text: (q.visual.title ? pdfText(q.visual.title) + '\n' : '') + plainCard,
                            fontSize: 8.5,
                            color: '#000000',
                            margin: [6, 4, 6, 4]
                        }]]
                    },
                    layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => '#94a3b8', vLineColor: () => '#94a3b8' },
                    margin: [0, 2, 0, 5]
                });
            }
        }

        if (q.visual?.scale_note || q.visual?.caption && q.id === 'FB733-A-V1-E01') {
            materials.push({text: q.visual.scale_note || q.visual.caption, fontSize: 8.5, color: '#000000', margin: [0, 0, 0, 4]});
        }
        if (isAnswers && q.visual?.teacher_credit) {
            materials.push({text: q.visual.teacher_credit, fontSize: 7.5, color: '#000000', margin: [0, 1, 0, 4]});
        }

        if (isOyss && q.table?.visualEquivalent && q.visual?.alt) {
            materials.push({ text: q.visual.alt, fontSize: 8, color: '#000000', margin: [0, 0, 0, 3] });
        }
        const hasPartSpaces = isOyss && !isAnswers && splitOyssStem(q.stem).parts.length > 0;
        const partSolutions = isOyss && isAnswers ? getOyssPartSampleAnswers(q) : null;
        const isPartFlow = hasPartSpaces || !!partSolutions;
        qStack.push(...(isOyss ? oyssQuestionFlow(q.stem, (text, type, partIndex) => {
            const prompt = {
                text, fontSize: 9.1, color: '#000000', lineHeight: 1.25,
                margin: [type === 'part' ? 8 : 0, 0, 0, 3], oyssStem: true
            };
            return type === 'part' && isPartFlow
                ? { stack: [prompt, partSolutions ? answerCell(partSolutions[partIndex]) : partSpacePdf(text,q,partIndex)], unbreakable: true }
                : prompt;
        }, materials) : materials));

        if (solutionVisuals[i]?.dataUrl) {
            qStack.push({
                image: solutionVisuals[i].dataUrl,
                width: Math.min(solutionVisuals[i].width, q.visual?.print_width || 360),
                alignment: 'center',
                margin: [0, 2, 0, 4]
            });
        }

        // V8.7: Çizgili Cevap Alanı / Kırmızı Çözüm (Örnek Çözüm · Puan sade formatı)
        if (isAnswers) {
            const answerText = pdfText(getQuestionSampleAnswer(q));
            if (!isOyss) qStack.push({
                text: exactGrade7 ? '' : 'Cevabınız ve Fen Bilimsel Gerekçeniz (Örnek Çözüm · ' + qPoints + ' Puan):',
                fontSize: 7.8,
                bold: true,
                italics: true,
                color: '#dc2626',
                margin: [0, 3, 0, 2]
            });

            if (!partSolutions) {
                if (isOyss && splitOyssStem(q.stem).parts.length) qStack.push({text:'Önceki kaydın toplu örnek çözümü',fontSize:8,bold:true,color:'#1e293b'});
                qStack.push(answerCell(answerText));
            }
            if (isOyss) qStack.push(rubricPdf(q,qPoints));
        } else {
            if (!isOyss) qStack.push({
                text: exactGrade7 ? '' : 'Cevabınız ve Fen Bilimsel Gerekçeniz:',
                fontSize: 7.8,
                bold: true,
                italics: true,
                color: '#000000',
                margin: [0, 3, 0, 2]
            });

            if (!hasPartSpaces) qStack.push(isOyss && oyssAnswerSpace(q.stem,q,-1).drawing ? partSpacePdf(q.stem,q,-1) : ruledAnswerPdf(lineCount));
        }

        // Keep normal questions together. Long multi-part questions have labelled, self-contained continuation blocks.
        const promptShape = splitOyssStem(q.stem);
        const actualPrintHeight = v => v?.width && v?.height ? v.height * Math.min(v.width, q.visual?.print_width || ((exactGrade7 || getActiveGrade() === '6') ? 360 : 190)) / v.width : 0;
        const imageHeight = visuals[i]?.kind === 'gallery' ? Math.max(0, ...visuals[i].items.map(it=>it.height * Math.min(it.width || 130,130)/(it.width || 130))) + 18 : actualPrintHeight(visuals[i]);
        const tableHeight = q.table ? ((q.table.rows?.length || 0) + 1) * 22 : 0;
        const cardHeight = q.visual?.html_card ? 100 : 0;
        const promptHeight = Math.ceil(String(q.stem).length / 85) * 13 + promptShape.parts.length * 4;
        const linesHeight = hasPartSpaces ? promptShape.parts.reduce((n, part, pos) => { const z = oyssAnswerSpace(part,q,pos); return n + (z.drawing ? z.drawingHeight + 6 + (z.text ? 17 * z.rows + 6 : 0) : 17 * Math.max(2,z.rows) + 6); },0) : 0;
        const answerHeight = isAnswers ? (partSolutions || [getQuestionSampleAnswer(q)]).reduce((n, a) => n + Math.max(1, Math.ceil(a.length / 82)) * 15 + 15, 0)
            + (attempt.criteriaMap?.[q.id] || exactAttemptCriteria(q,qPoints)).reduce((n,c)=>n+Math.max(1,Math.ceil(criterionDescription(c).length/95))*12,0) + 24 + actualPrintHeight(solutionVisuals[i]) : 0;
        const estimatedHeight = 35 + imageHeight + tableHeight + cardHeight + promptHeight + linesHeight + answerHeight;
        if (isPartFlow && estimatedHeight > (isAnswers ? 710 : 640)) {
            const first = qStack.findIndex(node => node.unbreakable && node.stack?.[0]?.oyssStem);
            if (first >= 0) {
                const common = qStack.slice(0, first);
                const parts = qStack.slice(first, first + promptShape.parts.length);
                const tail = qStack.slice(first + promptShape.parts.length);
                const introAndFirst = {stack:[...common,parts[0]],unbreakable:true,margin:[0,0,0,6]};
                docContent.push(introAndFirst);
                parts.slice(1).forEach((part,index) => {
                    const repeatHeader = {...common[0],text:`Soru ${i+1} (devam) [${qPoints} Puan]`};
                    const end = index === parts.length - 2 ? tail : [];
                    docContent.push({stack:[repeatHeader,...common.slice(1),part,...end],unbreakable:true,margin:[0,0,0,6]});
                });
            } else {
                docContent.push({stack:qStack,unbreakable:true,margin:[0,0,0,6]});
            }
        } else {
            docContent.push({stack:qStack,unbreakable:true,margin:[0,0,0,6]});
        }
    });

    if (isAnswers && exactGrade7 && !isOyss) {
        docContent.push({ text: 'Kısa rubrik ve kabul edilen ifadeler', ...(attempt.oyssVersion ? {} : { pageBreak: 'before' }), bold: true, fontSize: 13, margin: [0, 0, 0, 10] });
        questions.forEach((question, index) => {
            const points = pointsMap[question.id];
            const criteria = attempt.criteriaMap?.[question.id] || exactAttemptCriteria(question, points);
            docContent.push({
                stack: [
                    { text: `Soru ${index + 1} · ${points} puan`, bold: true, fontSize: 10 },
                    ...criteria.map(c => ({ text: `${c.points} p · ${criterionDescription(c)}`, fontSize: 8.5, margin: [0, 2, 0, 0] })),
                    ...(question.accepted_alternatives ? [{ text: question.accepted_alternatives, fontSize: 8.5, italics: true, margin: [0, 3, 0, 0] }] : [])
                ],
                unbreakable: true,
                margin: [0, 0, 0, 8]
            });
        });
    }

    const examPdfSafe = (s) => String(s ?? '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\s*→\s*/g, ' -> ')
        .replace(/\s*←\s*/g, ' <- ')
        .replace(/\s*↔\s*/g, ' <-> ')
        .replace(/\s*⇒\s*/g, ' => ')
        .replace(/≈/g, '~')
        .replace(/≥/g, '>=')
        .replace(/≤/g, '<=')
        .replace(/⊃/g, '>')
        .replace(/⊂/g, '<')
        .replace(/₁/g, '1')
        .replace(/₂/g, '2')
        .replace(/₃/g, '3');
    const sanitizeExamPdfTree = (node) => {
        if (typeof node === 'string') return examPdfSafe(node);
        if (Array.isArray(node)) return node.map(sanitizeExamPdfTree);
        if (node && typeof node === 'object') {
            const out = {};
            for (const [k, v] of Object.entries(node)) {
                if (k === 'oyssStem') continue;
                out[k] = (k === 'image' || k === 'dataUrl') ? v : sanitizeExamPdfTree(v);
            }
            return out;
        }
        return node;
    };

    const docDefinition = {
        pageSize: 'A4',
        pageOrientation: 'portrait',
        pageMargins: [36, 30, 36, 32],
        content: sanitizeExamPdfTree(docContent),
        footer: function(currentPage, pageCount) {
            return {
                text: `Sayfa ${currentPage} / ${pageCount} • fenupx.com`,
                alignment: 'center',
                fontSize: 8,
                color: '#000000',
                margin: [0, 10, 0, 0]
            };
        },
        defaultStyle: {
            font: 'Roboto'
        }
    };

    return new Promise((resolve, reject) => {
        try {
            const fonts = teacherHandwriting ? {
                Roboto: { normal: 'Roboto-Regular.ttf', bold: 'Roboto-Medium.ttf',
                    italics: 'Roboto-Italic.ttf', bolditalics: 'Roboto-MediumItalic.ttf' },
                ...pdfMake.fonts,
                Kalam: {
                    normal: examHandwritingFile,
                    bold: examHandwritingFile,
                    italics: examHandwritingFile,
                    bolditalics: examHandwritingFile
                }
            } : undefined;
            const vfs = teacherHandwriting ? { ...pdfMake.vfs, [examHandwritingFile]: handwritingData } : undefined;
            const pdfDoc = pdfMake.createPdf(docDefinition, undefined, fonts, vfs);
            pdfDoc.getBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error('PDF Blob oluşturulamadı.'));
            });
        } catch (err) {
            reject(err);
        }
    });
}

const PDF_DOWNLOAD_BTN_DEFAULT_HTML = '<i class="fas fa-file-pdf"></i> <span>PDF İndir</span>';
let pdfDownloadInFlight = false;
let activePdfJobToken = 0;
let activePdfJobController = null;

function restorePdfDownloadButton(btn = null) {
    const el = btn || $('btn-print-preview-download-pdf');
    if (!el) return;
    el.disabled = false;
    el.innerHTML = el.dataset.defaultHtml || PDF_DOWNLOAD_BTN_DEFAULT_HTML;
}

function cancelActiveExamPdfJob() {
    activePdfJobToken++;
    pdfDownloadInFlight = false;
    if (activePdfJobController) {
        try { activePdfJobController.abort(); } catch (_) {}
        activePdfJobController = null;
    }
    restorePdfDownloadButton();
}

async function downloadExamPdf(btnDownload = null) {
    if (!state.attempt || pdfDownloadInFlight) return;
    if (getAttemptIntegrityError(state.attempt)) {
        alert('Bu kaydın puan planı ile rubrik ölçütleri uyuşmadığı için PDF oluşturulamıyor. Mevcut cevapların korundu.');
        return;
    }
    const qs = getAttemptQuestions(state.attempt);
    if (qs.length === 0) return;

    const btn = btnDownload || $('btn-print-preview-download-pdf');
    if (btn && !btn.dataset.defaultHtml) {
        const curHtml = btn.innerHTML || '';
        btn.dataset.defaultHtml = curHtml.includes('Hazırlanıyor') ? PDF_DOWNLOAD_BTN_DEFAULT_HTML : curHtml;
    }

    const jobToken = ++activePdfJobToken;
    const jobMode = currentPrintMode;
    const jobAttempt = state.attempt;
    const jobRouteKey = jobAttempt?.routeKey || null;
    const jobStep = state.currentStep;
    const jobHash = typeof location !== 'undefined' ? location.hash : '';
    const jobController = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activePdfJobController = jobController;
    pdfDownloadInFlight = true;

    const isJobStillValid = () => {
        const modalEl = $('exam-print-preview-modal');
        const modalOpen = Boolean(modalEl && modalEl.classList.contains('is-open') && !modalEl.classList.contains('is-hidden'));
        return jobToken === activePdfJobToken
            && !jobController?.signal?.aborted
            && modalOpen
            && isExamSceneActive()
            && currentPrintMode === jobMode
            && state.attempt === jobAttempt
            && (state.attempt?.routeKey || null) === jobRouteKey
            && state.currentStep === jobStep
            && (typeof location === 'undefined' || location.hash === jobHash);
    };

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>PDF Hazırlanıyor...</span>';
    }

    try {
        const isAnswers = (jobMode === 'answers');
        const blob = await withPdfDeadline(generateExamPdfBlob(qs, jobAttempt, jobMode, { signal: jobController?.signal }), 60000,
            'PDF hazırlama süresi doldu. Yeniden deneyebilirsin.');
        if (!isJobStillValid()) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const scNum = jobAttempt?.scenarioNumber || getActiveScenarioNumber();
        const dlGrade = jobAttempt?.grade || revisionToGrade(jobAttempt?.contentRevision, getActiveGrade());
        const suffix = isAnswers ? '_CevapAnahtari' : '';
        a.download = `FenUpX_${dlGrade}Sinif_1Donem_${jobAttempt?.examNumber || 1}Yazili_Senaryo${scNum}${suffix}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
        if (err?.code === 'EXAM_PDF_CANCELLED' || !isJobStillValid()) return;
        console.warn('PDF oluşturulamadı:', err);
        if (err.code === 'EXAM_FONT_LOAD') {
            alert('Cevap anahtarının el yazısı yüklenemedi. Bağlantını kontrol edip yeniden deneyebilirsin.');
            return;
        }
        if (err.code === 'EXAM_IMAGE_LOAD') {
            alert('Bir soru görseli yüklenemediği için eksik PDF indirilmedi. Bağlantını kontrol edip tekrar deneyebilirsin; cevapların korundu.');
            return;
        }
        alert("Doğrudan PDF indirme bu tarayıcıda tamamlanamadı. Açılacak yazdırma penceresinden 'PDF Olarak Kaydet' seçeneğini kullanabilirsiniz.");
        const images = [...document.querySelectorAll('#exam-print-sheet img')];
        if (isJobStillValid() && images.every(img => img.complete && img.naturalWidth > 0)) window.print();
    } finally {
        if (jobToken === activePdfJobToken) {
            pdfDownloadInFlight = false;
            activePdfJobController = null;
            restorePdfDownloadButton(btn);
        }
    }
}

function openPrintPreview(triggerEl = null) {
    if (!state.attempt) return;
    if (isModernOyssAttempt(state.attempt) && (!Array.isArray(state.attempt.questionSnapshot) ||
        state.attempt.questionSnapshot.length !== state.attempt.ids?.length ||
        state.attempt.questionSnapshot.some((q,i)=>q?.id!==state.attempt.ids[i]))) {
        alert('Özgün soru görüntüsü bu kayıtta bulunmadığı için önceki sınavın PDF’si yeniden üretilemiyor. Kaydın ve cevapların korunuyor.');
        return;
    }
    if (getAttemptIntegrityError(state.attempt)) {
        alert('Bu kaydın puan planı ile rubrik ölçütleri uyuşmadığı için PDF önizlemesi açılamıyor. Mevcut cevapların korundu.');
        return;
    }
    currentPrintMode = 'blank';
    const qs = getAttemptQuestions(state.attempt);
    const scNum = state.attempt.scenarioNumber || getActiveScenarioNumber();
    const printEl = $('exam-print-sheet');
    const modalEl = $('exam-print-preview-modal');
    if (!printEl || !modalEl) return;

    // Bilgi İstasyonu PDF modundan çıkıp Yazılı Provası baskı modunu geri yükle
    modalEl.classList.remove('study-print-mode');
    printEl.classList.remove('study-print-mode');
    delete printEl.dataset.studyPrintMode;
    delete printEl.dataset.studyPrintScenario;
    const modalTitleEl = $('print-modal-title');
    if (modalTitleEl) modalTitleEl.innerHTML = '<i class="fas fa-file-pdf"></i> Soru Kâğıdı Baskı ve PDF Önizlemesi';
    const modeSwitchEl = modalEl.querySelector('.print-preview-mode-switch');
    if (modeSwitchEl) modeSwitchEl.style.display = '';
    const btnDownloadPdfReset = $('btn-print-preview-download-pdf');
    if (btnDownloadPdfReset) {
        btnDownloadPdfReset.style.display = '';
        cancelActiveExamPdfJob();
    }
    const btnSubmitReset = $('btn-print-preview-submit');
    if (btnSubmitReset) {
        btnSubmitReset.classList.remove('exam-btn-primary');
        btnSubmitReset.classList.add('exam-btn-secondary');
        btnSubmitReset.innerHTML = '<i class="fas fa-print"></i> <span>Yazdır</span>';
    }
    const btnCloseReset = $('btn-print-preview-close');
    if (btnCloseReset) btnCloseReset.innerHTML = '<i class="fas fa-times"></i> <span>Provaya Dön</span>';

    // GA4: pdf_onizleme_acildi etkinliği
    trackFenUpEvent('pdf_onizleme_acildi', {
        senaryo: `senaryo-${scNum}`
    });

    // Üst bilgi bandındaki senaryo ve soru sayısını dinamikleştir
    const subTitleEl = $('print-modal-subtitle') || modalEl.querySelector('.print-preview-title-group p');
    if (subTitleEl) {
        subTitleEl.textContent = `Senaryo ${scNum} standartlarında ${qs.length} açık uçlu soru. Toplam 100 puandır.`;
    }

    // Soru puanları haritası yoksa 5'in katları standardıyla tamamla (modern OYSS kayıtları korunur)
    if (isModernOyssAttempt(state.attempt)) {
        if (reconcileAttemptQuestionPoints(state.attempt, state.attempt.contentRevision || loadedRevision)) saveState();
    } else if (!state.attempt.questionPoints || Object.keys(state.attempt.questionPoints).length === 0) {
        state.attempt.questionPoints = calculateQuestionPoints(qs, SCORING_POLICY.targetTotal);
        state.attempt.totalPoints = SCORING_POLICY.targetTotal;
        state.attempt.scoringVersion = SCORING_POLICY.version;
        saveState();
    }

    // Tetikleyen düğmeyi sakla (kapatınca odağı geri vermek için)
    lastPrintTriggerElement = triggerEl || (document.activeElement && document.activeElement !== document.body ? document.activeElement : $('btn-practice-preview-print'));

    const printGrade = state.attempt.grade || revisionToGrade(state.attempt.contentRevision, getActiveGrade());
    const isOyss = isModernOyssAttempt(state.attempt);
    const exactGrade7 = Boolean(state.attempt.oyssVersion) || isRecordedQuestionPool(state.attempt.questionPoolVersion);
    printEl.classList.toggle('exam-print-v8', exactGrade7);
    printEl.innerHTML = `
        <div class="print-header">
            <div class="print-brand-row">
                <img src="fenupx-logo.png" alt="FenUp X Logo" class="print-logo" width="44" height="44">
                <div class="print-title-group">
                    <h1 class="print-school-title">FenUp X — Fen Bilimleri Yazılı Provası</h1>
                    <h2 class="print-sub-title">${printGrade}. Sınıf ${examScopeLabel(state.attempt?.examNumber || 1)} Provası (${formatScenarioTitle(scNum)})</h2>
                </div>
            </div>
            <div class="print-student-info-grid">
                <div class="print-info-item"><strong>Adı Soyadı:</strong> ..............................................................</div>
                <div class="print-info-item"><strong>Sınıfı / Şubesi:</strong> ....................</div>
                <div class="print-info-item"><strong>Okul No:</strong> ....................</div>
                <div class="print-info-item"><strong>Tarih:</strong> ....................</div>
                <div class="print-info-item"><strong>Puan:</strong> ...... / 100</div>
            </div>
        </div>
        <div class="print-instructions">
            <strong>Yönerge:</strong> Bu sınav ${formatScenarioTitle(scNum)} öğrenme çıktısı dağılımına uygun ${qs.length} açık uçlu sorudan oluşmaktadır. ${isOyss ? 'Soru puanları soru başlıklarında belirtilmiştir. Sınav toplam 100 puandır.' : 'Soru puanları soru köklerinin sonunda parantez içinde belirtilmiş olup sınav toplam 100 puandır.'} Cevaplarınızı ve fen bilimsel gerekçelerinizi soruların altındaki çizgili alanlara açıkça yazınız. Başarılar dileriz.
        </div>
        <div class="print-questions-flow">
            ${qs.map((q, i) => {
                const qPoints = state.attempt.questionPoints?.[q.id] || 15;
                const visual = q.answer_visual && !isOyss
                    ? `<div data-print-question-diagram="${esc(q.id)}"></div>`
                    : questionVisualHtml(q, { forPrint: true });

                const tHeaders = q.table ? (q.table.headers || q.table.columns || []) : [];
                const tRows = q.table ? (q.table.rows || []) : [];
                const table = !q.table ? '' : isOyss && q.table.visualEquivalent
                    ? `<p class="print-q-stem">${esc(q.visual?.alt || '')}</p>` : `
                    <table class="print-table">
                        ${q.table.caption ? `<caption>${esc(q.table.caption)}</caption>` : ''}
                        <thead><tr>${tHeaders.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
                        <tbody>${tRows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
                    </table>
                `;

                // 5'in katı soru puanına uygun fiziksel çizgili alan satır sayısı
                const lineCount = qPoints >= 20 ? 8 : (qPoints >= 15 ? 6 : 4);
                const hasParts = isOyss && splitOyssStem(q.stem).parts.length > 0;
                const single = isOyss && !hasParts ? oyssAnswerSpace(q.stem,q,-1) : null;
                const ruledLines = hasParts ? '' : single?.drawing ? '<div class="oyss-print-drawing" style="height:'+(single.drawingHeight+15)+'px"></div>'+('<div class="print-line"></div>'.repeat(single.text?single.rows:0)) : '<div class="print-line"></div>'.repeat(lineCount);

                return `
                    <div class="print-question-block${hasParts ? ' oyss-has-part-spaces' : ''}">
                        <div class="print-q-header">
                            <span class="print-q-num">Soru ${i + 1}</span>
                            <span class="print-q-points-bracket">[${qPoints} Puan]</span>
                        </div>
                        <div class="print-q-body">
                            ${isOyss ? oyssQuestionHtml(q.stem, table, visual, true, q.table?.visualEquivalent, hasParts ? (prompt,part,index) => partSpacePrint(prompt,part,index,q) : null, q.id) : `
                                <p class="print-q-stem">${esc(q.stem)} <strong>(${qPoints} puan)</strong></p>
                                ${table}
                                ${visual}`}
                        </div>
                        <div class="print-answer-lines-container print-answer-space exam-print-answer-lines">
                            ${hasParts ? '' : '<span class="print-lines-label">Cevabınız ve Fen Bilimsel Gerekçeniz:</span>'}
                            <div class="print-ruled-lines">
                                <div data-print-solution="${i}"></div>
                                <div class="print-blank-lines">
                                    ${ruledLines}
                                </div>
                            </div>
                        </div>
                        <div data-print-inline-rubric="${i}"></div>
                    </div>
                `;
            }).join('')}
        </div>
        <div data-print-rubrics></div>
        <div class="print-sheet-footer">
            <span>fenupx.com • ${printGrade}. Sınıf Fen Bilimleri Yazılı Provası</span>
        </div>
    `;

    // Ortak modal sözleşmesi: is-hidden kaldır, is-open ve active ekle, display flex yap
    modalEl.classList.remove('is-hidden');
    modalEl.classList.add('is-open', 'active');
    modalEl.style.display = 'flex';
    modalEl.setAttribute('aria-hidden', 'false');

    // Arka plan kaydırma kilidi
    document.body.classList.add('exam-modal-open');

    // V8.5: Baskı Önizleme Mod Değiştirici (Soru Kâğıdı vs Cevap Anahtarı)
    const curAttKey = state.attempt?.id || state.attempt?.routeKey || (qs.map(q => q.id).join(','));
    if (curAttKey !== lastPrintedAttemptId) {
        currentPrintMode = 'blank';
        lastPrintedAttemptId = curAttKey;
    }
    const btnModeBlank = $('btn-print-mode-blank');
    const btnModeAnswers = $('btn-print-mode-answers');

    const updatePrintModeUI = () => {
        const isAnswers = (currentPrintMode === 'answers');
        if (btnModeBlank) btnModeBlank.classList.toggle('active', !isAnswers);
        if (btnModeAnswers) btnModeAnswers.classList.toggle('active', isAnswers);
        if (printEl) printEl.classList.toggle('is-answers-mode', isAnswers);
        printEl.querySelectorAll('[data-print-solution]').forEach(slot => {
            if (!isAnswers) {
                slot.replaceChildren();
                return;
            }
            const index = Number(slot.dataset.printSolution);
            const q = qs[index];
            const qPoints = state.attempt.questionPoints?.[q.id] || 15;
            const partAnswers = isOyss ? getOyssPartSampleAnswers(q) : null;
            if (partAnswers && !q.answer_visual) { slot.replaceChildren(); return; }
            slot.innerHTML = `<div class="exam-print-handwritten-answer">
                ${isOyss && q.answer_visual ? questionVisualHtml({...q, visual:q.answer_visual}, { forPrint:true }) : ''}
                <div class="exam-print-answer-badge">Örnek Çözüm${isOyss ? '' : ` · ${qPoints} Puan`}</div>
                <p class="handwritten-text">${partAnswers ? '' : esc(getQuestionSampleAnswer(q))}</p>
            </div>`;
        });
        printEl.querySelectorAll('.print-question-block').forEach((block, index) => {
            const q = qs[index];
            const answers = isAnswers && isOyss ? getOyssPartSampleAnswers(q) : null;
            block.querySelectorAll('[data-print-part-solution]').forEach(slot => {
                const part = answers?.[Number(slot.dataset.printPartSolution)];
                slot.innerHTML = part ? `<div class="exam-print-handwritten-answer"><p class="handwritten-text">${esc(part)}</p></div>` : '';
            });
            const holder = block.querySelector('.print-answer-lines-container');
            if (holder) holder.hidden = (!isAnswers && !!block.querySelector('.oyss-print-part')) || (!!answers && !q.answer_visual);
            const inline = block.querySelector('[data-print-inline-rubric]');
            if (inline) {
                inline.replaceChildren();
                if (isAnswers && isOyss) {
                    const points = state.attempt.questionPoints[q.id];
                    const criteria = state.attempt.criteriaMap?.[q.id] || exactAttemptCriteria(q, points);
                    inline.innerHTML = `<section class="exam-print-rubrics"><h4>Puanlama anahtarı · ${esc(points)} puan</h4><ul>${criteria.map(c => `<li>${esc(c.points)} p · ${esc(criterionDescription(c))}</li>`).join('')}</ul>${q.accepted_alternatives ? `<p>${esc(q.accepted_alternatives)}</p>` : ''}</section>`;
                }
            }
        });
        printEl.querySelector('[data-print-rubrics]').innerHTML = isAnswers && exactGrade7 && !isOyss ? `<section class="exam-print-rubrics">
            <h3>Kısa rubrik ve kabul edilen ifadeler</h3>
            ${qs.map((q, index) => {
                const points = state.attempt.questionPoints[q.id];
                const criteria = state.attempt.criteriaMap?.[q.id] || exactAttemptCriteria(q, points);
                return `<article><h4>Soru ${index + 1} · ${esc(points)} puan</h4>
                    <ul>${criteria.map(c => `<li>${esc(c.points)} p · ${esc(criterionDescription(c))}</li>`).join('')}</ul>
                    ${q.accepted_alternatives ? `<p>${esc(q.accepted_alternatives)}</p>` : ''}
                </article>`;
            }).join('')}
        </section>` : '';

        printEl.querySelectorAll('[data-print-question-diagram]').forEach(slot => {
            const question = qs.find(q => q.id === slot.dataset.printQuestionDiagram);
            if (question) {
                const visual = isAnswers ? question.answer_visual : question.visual;
                slot.innerHTML = questionVisualHtml({...question, visual}, { forPrint: true });
            }
        });

        const schoolTitle = printEl.querySelector('.print-school-title');
        const subTitle = printEl.querySelector('.print-sub-title');
        const modalSub = $('print-modal-subtitle') || modalEl.querySelector('.print-preview-title-group p');

        if (isAnswers) {
            if (schoolTitle) schoolTitle.textContent = 'FenUp X — Örnek Cevap Anahtarı & Çözüm Rehberi';
            if (subTitle) subTitle.textContent = `${printGrade}. Sınıf ${examScopeLabel(state.attempt?.examNumber || 1)} Cevap Anahtarı (${formatScenarioTitle(scNum)})`;
            if (modalSub) modalSub.textContent = `Örnek Cevap Anahtarı & Çözüm Rehberi — Senaryo ${scNum} standartlarında ${qs.length} açık uçlu soru. Toplam 100 puandır.`;
        } else {
            if (schoolTitle) schoolTitle.textContent = 'FenUp X — Fen Bilimleri Yazılı Provası';
            if (subTitle) subTitle.textContent = `${printGrade}. Sınıf ${examScopeLabel(state.attempt?.examNumber || 1)} Provası (${formatScenarioTitle(scNum)})`;
            if (modalSub) modalSub.textContent = `Senaryo ${scNum} standartlarında ${qs.length} açık uçlu soru. Toplam 100 puandır.`;
        }
    };

    if (btnModeBlank) {
        btnModeBlank.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (currentPrintMode !== 'blank') cancelActiveExamPdfJob();
            currentPrintMode = 'blank';
            updatePrintModeUI();
        };
    }

    if (btnModeAnswers) {
        btnModeAnswers.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (currentPrintMode !== 'answers') cancelActiveExamPdfJob();
            currentPrintMode = 'answers';
            updatePrintModeUI();
            trackFenUpEvent('pdf_cevap_anahtari_goruntulendi', {
                senaryo: `senaryo-${scNum}`
            });
        };
    }

    updatePrintModeUI();

    // PDF İndir butonu
    const btnDownloadPdf = $('btn-print-preview-download-pdf');
    if (btnDownloadPdf) {
        btnDownloadPdf.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            downloadExamPdf(btnDownloadPdf);
        };
    }

    // Yazdır butonu: gerçek window.print() başlatır, veriyi bozmaz
    const btnSubmit = $('btn-print-preview-submit');
    if (btnSubmit) {
        btnSubmit.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.print();
        };
    }

    // Provaya Dön butonu: modalı kapatır, soru ve cevapları korur
    const btnClose = $('btn-print-preview-close');
    if (btnClose) {
        btnClose.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            closePrintPreview();
        };
    }

    // Backdrop tıklandığında kapat
    modalEl.onclick = (e) => {
        if (e.target === modalEl) {
            e.preventDefault();
            closePrintPreview();
        }
    };

    // Açılışta odağı birincil düğmeye (PDF İndir veya Yazdır) taşı
    setTimeout(() => {
        if (btnDownloadPdf) {
            btnDownloadPdf.focus();
        } else if (btnSubmit) {
            btnSubmit.focus();
        } else if (modalEl) {
            modalEl.focus();
        }
    }, 50);
}

function closePrintPreview() {
    cancelActiveExamPdfJob();
    const modalEl = $('exam-print-preview-modal');
    const printEl = $('exam-print-sheet');
    if (modalEl) {
        modalEl.classList.remove('is-open', 'active', 'study-print-mode');
        modalEl.classList.add('is-hidden');
        modalEl.style.display = 'none';
        modalEl.setAttribute('aria-hidden', 'true');
    }
    if (printEl) {
        printEl.classList.remove('study-print-mode');
    }

    // Arka plan kaydırma kilidini temizle
    document.body.classList.remove('exam-modal-open');

    // Tetikleyen düğmeye odağı geri ver
    if (lastPrintTriggerElement && typeof lastPrintTriggerElement.focus === 'function') {
        try {
            lastPrintTriggerElement.focus({ preventScroll: true });
        } catch (_) {}
    }
}

// --- YÖNETİCİ PANELİ: SORU HAVUZU VE İKİ KADEMELİ HİYERARŞİK İNCELEME (Admin Only) ---
let currentAdminGrade = 'all';
let currentAdminOutcome = 'all';

function getCombinedAdminPoolQuestions() {
    const combined = [];
    for (const rev of ADMIN_POOL_REVISIONS) {
        const cached = resolvedDataCache.get(rev);
        const list = cached?.allQuestions || cached?.questions;
        if (Array.isArray(list)) {
            combined.push(...list.filter(question => !cached.replacedQuestionIds?.has(question.id)));
        }
    }
    const diffWeight = { 'easy': 1, 'medium': 2, 'hard': 3 };
    return combined.sort((a, b) => {
        const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
        const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
        const diffO = (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
        if (diffO !== 0) return diffO;
        const dA = diffWeight[a.difficulty] || 2;
        const dB = diffWeight[b.difficulty] || 2;
        if (dA !== dB) return dA - dB;
        return (a.id || '').localeCompare(b.id || '');
    });
}

export async function refreshAdminQuestionCount() {
    const tab = $('btn-admin-tab-questions');
    if (tab) tab.innerHTML = '<i class="fas fa-clipboard-list"></i> Yazılı Soru Havuzu (Yükleniyor…)';
    currentAdminGrade = 'all';
    currentAdminOutcome = 'all';
    const gradeButtons = document.querySelectorAll('#admin-grade-filters .admin-grade-btn');
    if (gradeButtons && gradeButtons.length > 0) {
        gradeButtons.forEach(btn => {
            btn.classList.toggle('active', (btn.getAttribute('data-grade') || 'all') === 'all');
        });
    }
    const results = await Promise.all(ADMIN_POOL_REVISIONS.map(rev => loadData(rev, false, false)));
    const ok = results.every(Boolean);
    const allQuestions = getCombinedAdminPoolQuestions();
    if (ok && allQuestions.length > 0) {
        if (tab) tab.innerHTML = `<i class="fas fa-clipboard-list"></i> Yazılı Soru Havuzu (${allQuestions.length} Soru)`;
    } else {
        if (tab) tab.innerHTML = '<i class="fas fa-clipboard-list"></i> Yazılı Soru Havuzu (Yüklenemedi)';
    }
    return ok;
}

export function renderAdminQuestionReview() {
    const bankSelect = $('admin-bank-select');
    const outcomeFilter = $('admin-filter-outcome');
    const gradeButtons = document.querySelectorAll('#admin-grade-filters .admin-grade-btn');
    const container = $('admin-review-container');
    const tabBtn = $('btn-admin-tab-questions');
    if (!bankSelect || !container) return;

    const allLoaded = ADMIN_POOL_REVISIONS.every(rev => resolvedDataCache.has(rev));
    if (!allLoaded) {
        container.textContent = 'Soru havuzu yükleniyor…';
        Promise.all(ADMIN_POOL_REVISIONS.map(rev => loadData(rev, false, false))).then(results => {
            if (results.every(Boolean)) renderAdminQuestionReview();
            else container.textContent = 'Soru havuzu yüklenemedi. Sekmeyi yeniden açarak deneyebilirsin.';
        });
        return;
    }

    const allQuestions = getCombinedAdminPoolQuestions();
    if (allQuestions.length === 0) {
        container.innerHTML = '<p style="color:#aaa;">Soru havuzu yükleniyor veya boş.</p>';
        return;
    }

    // 1. Kademe: Sınıf Filtresi Butonlarını Dinle
    if (gradeButtons && gradeButtons.length > 0) {
        gradeButtons.forEach(btn => {
            btn.classList.toggle('active', (btn.getAttribute('data-grade') || 'all') === currentAdminGrade);
            if (!btn.dataset.bound) {
                btn.dataset.bound = 'true';
                btn.onclick = () => {
                    gradeButtons.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    currentAdminGrade = btn.getAttribute('data-grade') || 'all';
                    currentAdminOutcome = 'all';
                    renderAdminQuestionReview();
                };
            }
        });
    }

    // Sınıfa göre filtrele (Tümü seçiliyken aktif tüm sınıfların toplamı, tek sınıf seçildiğinde o sınıfın soruları)
    const questionsByGrade = allQuestions.filter(q => {
        if (currentAdminGrade === 'all') return true;
        const qGrade = q.grade ? String(q.grade) : (q.outcome_id?.startsWith('FB.5.') ? '5' : q.outcome_id?.startsWith('FB.6.') ? '6' : q.outcome_id?.startsWith('FB.7.') ? '7' : q.outcome_id?.startsWith('FB.8.') ? '8' : '7');
        return qGrade === currentAdminGrade;
    });

    const activePoolCount = currentAdminGrade === 'all' ? allQuestions.length : questionsByGrade.length;
    if (tabBtn) {
        tabBtn.innerHTML = `<i class="fas fa-clipboard-list"></i> Yazılı Soru Havuzu (${activePoolCount} Soru)`;
    }
    const descP = $('admin-questions-desc');
    if (descP) {
        descP.textContent = `Toplam havuz: ${activePoolCount} soru. MEB Türkiye Yüzyılı Maarif Modeli soru havuzu, rubrikleri ve öğretmen inceleme durumları.`;
    }

    // 2. Kademe: Kazanım Filtresi Seçeneklerini Doldur
    if (outcomeFilter) {
        const outcomes = Array.from(new Set(questionsByGrade.map(q => q.outcome_id).filter(Boolean)))
            .sort((a, b) => {
                const oA = OUTCOME_ORDER.indexOf(a);
                const oB = OUTCOME_ORDER.indexOf(b);
                return (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
            });
        const prevOutcome = currentAdminOutcome;
        outcomeFilter.innerHTML = `<option value="all">Tüm Kazanımlar (${questionsByGrade.length} Soru)</option>` + 
            outcomes.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
        
        if (outcomes.includes(prevOutcome)) {
            outcomeFilter.value = prevOutcome;
        } else {
            outcomeFilter.value = 'all';
            currentAdminOutcome = 'all';
        }

        outcomeFilter.onchange = () => {
            currentAdminOutcome = outcomeFilter.value;
            renderFilteredQuestions(questionsByGrade, bankSelect, container);
        };
    }

    renderFilteredQuestions(questionsByGrade, bankSelect, container);
}

function renderFilteredQuestions(questionsByGrade, bankSelect, container) {
    let finalQuestions = questionsByGrade;
    if (currentAdminOutcome !== 'all') {
        finalQuestions = questionsByGrade.filter(q => q.outcome_id === currentAdminOutcome);
    }

    let count = $('admin-question-filter-count');
    if (!count) { count = document.createElement('p'); count.id = 'admin-question-filter-count'; count.setAttribute('role', 'status'); container.before(count); }
    count.textContent = `Filtre sonucu: ${finalQuestions.length} soru`;

    if (finalQuestions.length === 0) {
        bankSelect.innerHTML = '<option value="">Bu filtrede soru bulunamadı</option>';
        container.innerHTML = '<div style="text-align:center; padding:30px; color:#94a3b8;"><i class="fas fa-search" style="font-size:2rem; margin-bottom:10px; color:#f59e0b;"></i><p>Seçilen sınıf ve kazanım filtresine uygun soru bulunamadı.</p></div>';
        return;
    }

    const diffWeight = { 'easy': 1, 'medium': 2, 'hard': 3 };
    const sortedQuestions = [...finalQuestions].sort((a, b) => {
        const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
        const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
        const diffO = (oA === -1 ? 999 : oA) - (oB === -1 ? 999 : oB);
        if (diffO !== 0) return diffO;
        const dA = diffWeight[a.difficulty] || 2;
        const dB = diffWeight[b.difficulty] || 2;
        if (dA !== dB) return dA - dB;
        return (a.id || '').localeCompare(b.id || '');
    });

    // Soruları OUTCOME_ORDER ve zorluk sırasına göre seçiciye doldur
    const selectHtml = sortedQuestions.map((q, idx) => {
        return `<option value="${esc(q.id)}">${idx + 1}. [${esc(q.outcome_id)}] ${esc(q.id)} · ${names[q.difficulty] || ''} · ${esc(q.title)}</option>`;
    }).join('');

    const prevVal = bankSelect.value;
    bankSelect.innerHTML = selectHtml;

    if (prevVal && sortedQuestions.some(item => item.id === prevVal)) {
        bankSelect.value = prevVal;
    }

    bankSelect.onchange = () => {
        const q = sortedQuestions.find(item => item.id === bankSelect.value);
        if (q) displayAdminQuestion(q, container);
    };

    const selectedQ = sortedQuestions.find(item => item.id === bankSelect.value) || sortedQuestions[0];
    if (selectedQ) {
        displayAdminQuestion(selectedQ, container);
    }
}

function displayAdminQuestion(q, container) {
    const qBase = q.assetBase || ASSET_BASE;
    const isWhiteBg = q.visual?.print_background === 'white';
    const visual = q.visual?.asset ? `
        <div style="margin: 12px 0; text-align:center;">
            <img src="${esc(qBase + q.visual.asset + '?v=' + CONTENT_V6_VERSION)}" alt="${esc(q.visual.alt || '')}" style="max-width:100%; max-height:240px; border-radius:8px; border:1px solid rgba(255,255,255,0.1);${isWhiteBg ? ' background:#ffffff; padding:8px;' : ''}">
        </div>
    ` : '';

    const tHeaders = q.table ? (q.table.headers || q.table.columns || []) : [];
    const tRows = q.table ? (q.table.rows || []) : [];
    const table = q.table ? `
        <table class="exam-table" style="margin: 12px 0;">
            ${q.table.caption ? `<caption>${esc(q.table.caption)}</caption>` : ''}
            <thead><tr>${tHeaders.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${tRows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
    ` : '';

    const renderCriteria = criteria => criteria.map((r, i) => `
        <div style="background: rgba(30,41,59,0.7); border:1px solid rgba(148,163,184,0.2); border-radius:8px; padding:10px; margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; font-weight:bold; color:#f8fafc; font-size:0.95rem;">
                <span>Ölçüt ${i + 1}: ${esc(r.text)}</span>
                <span style="color:#2dd4bf;">${r.points} Puan</span>
            </div>
            ${r.return_card_ids ? `<div style="font-size:0.8rem; color:#94a3b8; margin-top:4px;">Eksiklikte önerilen kart: ${r.return_card_ids.join(', ')}</div>` : ''}
        </div>
    `).join('');

    const rubrics = q.allowed_points
        ? q.allowed_points.map(points => `<h5>${esc(points)} puan</h5>${renderCriteria(exactAttemptCriteria(q, points))}`).join('')
        : renderCriteria(q.rubric || []);

    container.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:8px;">
            <span style="background:rgba(45,212,191,0.2); color:#2dd4bf; padding:3px 10px; border-radius:6px; font-weight:bold; font-size:0.85rem;">${esc(q.id)}</span>
            <span style="color:#cbd5e1; font-size:0.85rem;">${esc(q.outcome_id)} · ${names[q.difficulty] || ''} · Aile: ${esc(q.family_id)}</span>
            <span style="background:rgba(245,158,11,0.2); color:#f59e0b; padding:3px 10px; border-radius:6px; font-size:0.85rem; font-weight:bold;">${esc(q.allowed_points?.join(' / ') || 10)} Puan</span>
        </div>
        <h3 style="color:#fff; font-size:1.2rem; margin:0 0 10px 0;">${esc(q.title)}</h3>
        <p style="color:#cbd5e1; font-size:1rem; line-height:1.6; margin-bottom:10px;">${esc(q.stem)}</p>
        ${table}
        ${visual}
        <div style="background:rgba(56,189,248,0.1); border-left:3px solid #38bdf8; padding:8px 12px; margin:12px 0; border-radius:0 8px 8px 0;">
            <strong style="color:#38bdf8; font-size:0.85rem;"><i class="fas fa-lightbulb"></i> İpucu:</strong>
            <span style="color:#cbd5e1; font-size:0.85rem;"> ${esc(q.hint)}</span>
        </div>
        <div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); border-radius:10px; padding:12px; margin:12px 0;">
            <h4 style="color:#34d399; margin:0 0 6px 0; font-size:0.95rem;"><i class="fas fa-check-circle"></i> Örnek Bilimsel Cevap</h4>
            <p style="color:#f8fafc; margin:0 0 8px 0; font-size:0.95rem;">${esc(q.sample_answer)}</p>
            <p style="color:#fef3c7; background:rgba(245,158,11,0.1); padding:6px 10px; border-radius:6px; font-size:0.8rem; margin:0;">
                <strong>Bilimsel Eşdeğerlik:</strong> ${esc(q.accepted_alternatives)}
            </p>
        </div>
        <div style="margin-top:14px;">
            <h4 style="color:#cbd5e1; font-size:0.95rem; margin-bottom:8px;"><i class="fas fa-list-ol"></i> Rubrik Kriterleri (Öz Değerlendirme Ölçütleri):</h4>
            ${rubrics}
        </div>
    `;
}

// --- İNTERAKTİF FİZİKSEL İŞ MODELİ (Kaldır / Tut / Yatay Taşı) ---
function setupMotion() {
    let mode = 'lift';
    let p = 0;
    let running = false;
    let startTime = 0;
    let startP = 0;

    const visual = $('exam-visual');
    if (!visual) return;

    visual.innerHTML = `
        <div class="exam-controls" aria-label="Hareket durumu">
            <button data-mode="lift" aria-pressed="true">Kaldır</button>
            <button data-mode="hold">Tut</button>
            <button data-mode="carry">Yatay Taşı</button>
        </div>
        <div id="motion-scene" style="width:100%; display:flex; justify-content:center;"></div>
        <label class="exam-range-label" for="motion-progress">
            <span>Hareket adımı</span>
            <output id="motion-number">0%</output>
        </label>
        <input type="range" class="exam-slider" id="motion-progress" min="0" max="100" value="0" step="1" aria-label="Hareket ilerleme kaydırıcısı">
        <div class="exam-controls">
            <button id="motion-play"><i class="fas fa-play"></i> Oynat</button>
            <button id="motion-reset"><i class="fas fa-undo"></i> Başa Al</button>
        </div>
        <div class="exam-status-box" id="motion-status" aria-live="polite"></div>
        <p class="exam-caption">Yalnız elin yukarı kuvveti incelenir. Yatay taşımada yükseklik ve hız sabit, sallanma yok. Hareket süresi temsili; kütle veya ivme hesabı yapılmaz.</p>
    `;

    function draw() {
        const x = mode === 'carry' ? 70 + 280 * p : 150;
        const y = mode === 'lift' ? 210 - 110 * p : mode === 'hold' ? 100 : 175;
        const label = mode === 'hold'
            ? DATA.interactives.motion.hold
            : p === 0
                ? DATA.interactives.motion.start
                : mode === 'lift'
                    ? DATA.interactives.motion.lift
                    : DATA.interactives.motion.carry;

        const movement = p === 0 ? '' : mode === 'lift'
            ? arrow(380, 250, 380, 250 - 150 * p, '#c7781e')
            : mode === 'carry'
                ? arrow(70, 285, 70 + 330 * p, 285, '#c7781e')
                : '';

        const sceneEl = $('motion-scene');
        if (sceneEl) {
            sceneEl.innerHTML = `
                <svg viewBox="0 0 480 340" role="img" aria-label="${label}. Elin kuvveti yukarı." style="width:100%; max-width:480px; height:auto;">
                    ${defs}
                    <rect width="480" height="340" rx="16" fill="#0f172a"/>
                    <text x="20" y="36" fill="#f8fafc" font-size="20" font-weight="700">${label}</text>
                    <path d="M30 270H450" stroke="#334155" stroke-width="2"/>
                    <rect x="${x}" y="${y}" width="60" height="45" rx="6" fill="#d7a66e" stroke="#946e42" stroke-width="2"/>
                    ${arrow(x + 30, y - 4, x + 30, y - 64, '#087f82')}
                    <text x="20" y="322" font-size="18" font-weight="700" fill="#2dd4bf">Kuvvet: yukarı</text>
                    <text x="240" y="322" font-size="18" font-weight="700" fill="#f59e0b">Yer değiştirme</text>
                    ${movement}
                </svg>
            `;
        }

        const progressEl = $('motion-progress');
        const numberEl = $('motion-number');
        const statusEl = $('motion-status');
        if (progressEl) progressEl.value = Math.round(p * 100);
        if (numberEl) numberEl.textContent = Math.round(p * 100) + '%';
        if (statusEl) {
            statusEl.textContent = mode === 'hold'
                ? DATA.interactives.motion.hold_status
                : p === 0
                    ? DATA.interactives.motion.start_status
                    : mode === 'lift'
                        ? DATA.interactives.motion.lift_status
                        : DATA.interactives.motion.carry_status;
        }
    }

    function pause() {
        running = false;
        if (activeFrame !== null) {
            cancelAnimationFrame(activeFrame);
            activeFrame = null;
        }
        const playBtn = $('motion-play');
        if (playBtn) playBtn.innerHTML = '<i class="fas fa-play"></i> Oynat';
    }

    visual.querySelectorAll('[data-mode]').forEach(btn => {
        btn.onclick = () => {
            pause();
            mode = btn.dataset.mode;
            p = 0;
            visual.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
            draw();
        };
    });

    const progressInput = $('motion-progress');
    if (progressInput) {
        progressInput.oninput = e => {
            pause();
            p = Number(e.target.value) / 100;
            draw();
        };
    }

    const resetBtn = $('motion-reset');
    if (resetBtn) {
        resetBtn.onclick = () => {
            pause();
            p = 0;
            draw();
        };
    }

    const playBtn = $('motion-play');
    if (playBtn) {
        playBtn.onclick = () => {
            if (running) {
                pause();
                return;
            }
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                p = (p >= 1) ? 0 : 1;
                draw();
                return;
            }
            if (p >= 1) p = 0;
            running = true;
            startTime = performance.now();
            startP = p;
            playBtn.innerHTML = '<i class="fas fa-pause"></i> Duraklat';

            function step(t) {
                p = Math.min(1, startP + (t - startTime) / 2400);
                draw();
                if (p >= 1) {
                    pause();
                    return;
                }
                activeFrame = requestAnimationFrame(step);
            }
            activeFrame = requestAnimationFrame(step);
        };
    }

    activeAnimationCleanup = pause;
    draw();
}

// --- İNTERAKTİF KARŞILAŞTIRMA (force-compare & distance-compare) ---
function setupCompare(kind) {
    const isForce = (kind === 'force-compare');
    const visual = $('exam-visual');
    if (!visual) return;

    visual.innerHTML = `
        <div id="compare-scene" style="width:100%; display:flex; justify-content:center;"></div>
        <label class="exam-range-label" for="compare-value">
            <span>B denemesi: ${isForce ? 'Kuvvet' : 'Yer Değiştirme'}</span>
            <output id="compare-number"></output>
        </label>
        <input type="range" class="exam-slider" id="compare-value" min="${isForce ? 5 : 1}" max="${isForce ? 30 : 4}" step="${isForce ? 5 : 1}" value="${isForce ? 20 : 3}">
        <div class="exam-status-box" id="compare-status" aria-live="polite"></div>
        <p class="exam-caption">Sabit kuvvetler hareket yönündedir. Süre ve hız modellenmez. Oklar kendi büyüklükleri içinde ortak ölçeklidir.</p>
    `;

    function draw() {
        const valEl = $('compare-value');
        if (!valEl) return;
        const v = Number(valEl.value);
        const fa = 10;
        const fb = isForce ? v : 10;
        const da = isForce ? 2 : 1;
        const db = isForce ? 2 : v;

        const numEl = $('compare-number');
        if (numEl) numEl.textContent = v + (isForce ? ' N' : ' m');

        let rows = '';
        for (const [y, l, f, d] of [[60, 'A', fa, da], [210, 'B', fb, db]]) {
            rows += `
                <text x="20" y="${y}" font-size="22" font-weight="700" fill="#f8fafc">${l} denemesi</text>
                ${arrow(30, y + 40, 30 + f * 11, y + 40, '#087f82')}
                <text x="30" y="${y + 80}" font-size="20" font-weight="700" fill="#2dd4bf">${f} N</text>
                ${arrow(30, y + 112, 30 + d * 95, y + 112, '#c7781e')}
                <text x="355" y="${y + 115}" font-size="20" font-weight="700" fill="#f59e0b">${d} m</text>
            `;
        }

        const sceneEl = $('compare-scene');
        if (sceneEl) {
            sceneEl.innerHTML = `
                <svg viewBox="0 0 480 365" role="img" aria-label="A: ${fa} N ve ${da} m. B: ${fb} N ve ${db} m." style="width:100%; max-width:480px; height:auto;">
                    ${defs}
                    <rect width="480" height="365" rx="16" fill="#0f172a"/>
                    ${rows}
                </svg>
            `;
        }

        const a = fa * da;
        const b = fb * db;
        const statusEl = $('compare-status');
        if (statusEl) {
            statusEl.textContent = (b === a
                ? DATA.interactives.comparison.equal
                : b > a
                    ? DATA.interactives.comparison.b_more
                    : DATA.interactives.comparison.a_more) + ' ' + (isForce
                ? DATA.interactives.comparison.force_hint
                : DATA.interactives.comparison.distance_hint);
        }
    }

    const valInput = $('compare-value');
    if (valInput) valInput.oninput = draw;
    draw();
}

// --- İNTERAKTİF ÖĞRETİM SEKMELERİ (mission-tools, debris-strategies, cosmic-levels) ---
function setupLearning(kind) {
    const groups = DATA.interactives?.study;
    if (!groups) return;
    const items = groups[kind];
    const visual = $('exam-visual');
    if (!visual || !items) return;

    const imgTag = visual.querySelector('img');
    const imageHtml = imgTag ? imgTag.outerHTML : '';

    visual.innerHTML = `
        ${imageHtml}
        <div class="exam-controls" id="learn-controls"></div>
        <div class="exam-status-box" id="learn-status" aria-live="polite"></div>
        <p class="exam-caption">Şematik öğretim gösterimi. Gerçek ölçek veya yörünge dinamiği modeli değildir.</p>
    `;

    const row = $('learn-controls');
    if (row) {
        items.forEach((item, idx) => {
            const b = document.createElement('button');
            b.textContent = item[0];
            b.setAttribute('aria-pressed', String(idx === 0));
            b.onclick = () => {
                row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
                const st = $('learn-status');
                if (st) st.textContent = item[1];
            };
            row.appendChild(b);
        });
    }

    const statusEl = $('learn-status');
    if (statusEl && items[0]) statusEl.textContent = items[0][1];
}

// --- SENARYO SORU SEÇİMİ VE GEÇMİŞ YÖNETİMİ ---
export function getQuestionHistoryStats(q, history) {
    if (!history) return { count: 0, last: 0 };
    let totalCount = 0;
    let maxLast = 0;
    const rKey = q.repeat_key || q.id.replace(/-V\d+-/, '-');

    for (const [key, val] of Object.entries(history)) {
        if (!val) continue;
        const normKey = val.repeat_key || key.replace(/-V\d+-/, '-');
        if (key === q.id || normKey === rKey || (q.repeat_key && (key === q.repeat_key || normKey === q.repeat_key))) {
            totalCount += (Number(val.count) || 0);
            maxLast = Math.max(maxLast, Number(val.last) || 0);
        }
    }
    return { count: totalCount, last: maxLast };
}

export function getScenarioQuota(scenario, profileName, run = 0) {
    if ((scenario.grade || 7) === 7 && scenario.exam !== 2 && (scenario.scenario === 2 || scenario.scenario === 5)) {
        const conf = profiles[profileName];
        if (conf) {
            return conf.cycles ? conf.cycles[run % conf.cycles.length] : conf.allocation;
        }
    }
    const quota = {};
    const allocs = scenario.allocation;
    const oneCountOutcomes = allocs.filter(a => a.count === 1).map(a => a.outcome_id);
    const hardPickIdx = run % Math.max(1, oneCountOutcomes.length);
    const medPickIdx = (run + 1) % Math.max(1, oneCountOutcomes.length);

    for (const a of allocs) {
        const oid = a.outcome_id;
        quota[oid] = { easy: 0, medium: 0, hard: 0 };
        if (profileName === 'temel') {
            if (a.count === 1) quota[oid].easy = 1;
            else if (a.count === 2) quota[oid].easy = 2;
            else if (a.count === 3) { quota[oid].easy = 2; quota[oid].medium = 1; }
        } else if (profileName === 'zorlayici') {
            if (a.count === 1) quota[oid].hard = 1;
            else if (a.count === 2) { quota[oid].medium = 1; quota[oid].hard = 1; }
            else if (a.count === 3) { quota[oid].easy = 1; quota[oid].medium = 1; quota[oid].hard = 1; }
        } else {
            // dengeli
            if (a.count === 1) {
                if (oneCountOutcomes[hardPickIdx] === oid) quota[oid].hard = 1;
                else if (oneCountOutcomes[medPickIdx] === oid && oneCountOutcomes.length > 1) quota[oid].medium = 1;
                else quota[oid].easy = 1;
            } else if (a.count === 2) {
                quota[oid].easy = 1;
                quota[oid].medium = 1;
            } else if (a.count === 3) {
                quota[oid].easy = 1;
                quota[oid].medium = 1;
                quota[oid].hard = 1;
            }
        }
    }
    return quota;
}

export function getProfileTotals(scenario, profileName, run = 0) {
    return Object.values(getScenarioQuota(scenario, profileName, run)).reduce((sum, q) => {
        for (const d of ['easy','medium','hard']) sum[d] += q[d] || 0;
        return sum;
    }, {easy:0,medium:0,hard:0});
}

const reviewedVisualPaths = /\/(?:g7-2y-[ab]-v1|g7-visual-c-v1|g7-s5-pilot-v1|v8\.9\.74|v8\.9\.75)\//;

export function hasReviewedQuestionVisual(question) {
    if (question?.visual?.pedagogical_visual && (question.visual.asset || question.visual.html_card)) {
        return true;
    }
    const path = question?.visual?.asset;
    return !!path && (reviewedVisualPaths.test('/' + path) ||
        (question.visual_draft && /^assets\/(?:hubble|iss|sun|andromeda)\.jpg$/.test(path)) ||
        /^(?:assets\/(?:debris-impact|shuttle-day|rocket|cassini|iss|sun|andromeda|hubble)\.jpg)$/.test(path));
}

export function selectQuestions(profileName, history, run = 0) {
    const scenario = getActiveScenario();
    if (loadedRevision !== getActiveContentRevision() || String(scenario.grade) !== getActiveGrade()) {
        throw new Error('Seçtiğin sınıfın soru havuzu henüz hazır değil.');
    }
    const targetCount = scenario.question_count;
    const quota = getScenarioQuota(scenario, profileName, run);
    if (isRecordedQuestionPool(DATA?.questionPoolVersion)) {
        if (DATA.questionPoolVersion === GRADE7_QUESTION_POOL_VERSION && scenario.exam !== 2 && scenario.scenario === 5) {
            throw new Error('Senaryo 5 arşivde. Yeni prova için güncel Senaryo 1–4 arasından seçim yapabilirsin.');
        }
        const isG6Rev92 = DATA.questionPoolVersion === GRADE6_U1_POOL_VERSION && Boolean(DATA.rev92PoolVersion);
        const isG5V8980 = Boolean(DATA.grade5V8980Loaded);
        const visualTarget = (currentGrade7VisualDraft()?.allowFirst || isG6Rev92 || isG5V8980) ? Math.round(targetCount * 0.6) : 0;
        const energyComparisonIds = new Set([
            'FB722-V8-E01-D1', 'FB722-V8-E06-D1', 'FB722-PILOT-V2-1',
            'FB722-B-V1-M01-D1', 'FB722-V8-M04',
            'FB722-B-V2-H01', 'FB722-V8-H01'
        ]);
        const workFullSkillIds = new Set([
            'FB721-B-V1-M01', 'FB721-B-V1-E01-D3', 'FB721-V8-E05-D3',
            'FB721-C-P2-H01-D3', 'FB721-V8-H01'
        ]);
        const g5ScaleReadingIds = new Set([
            'FB521-V2-E04', 'FB521-V2-H01', 'FB521-V2-H02',
            'FB521-V2-E01-D1', 'FB521-V2-E02-D1', 'FB521-V2-E03-D2',
            'FB521-V2-M02-D1', 'FB521-V2-M03-D1', 'FB521-V2-M04-D2'
        ]);
        const hasOutcomeQuota = (oid, exact = null) => scenario.allocation.some(row => row.outcome_id === oid && (exact === null ? row.count > 0 : row.count === exact));
        const mandatoryFilters = [];
        if (DATA.questionPoolVersion === GRADE7_QUESTION_POOL_VERSION) {
            if (hasOutcomeQuota('FB.7.2.2')) mandatoryFilters.push({ oid: 'FB.7.2.2', set: energyComparisonIds, sole: hasOutcomeQuota('FB.7.2.2', 1) });
            if (hasOutcomeQuota('FB.7.2.1')) mandatoryFilters.push({ oid: 'FB.7.2.1', set: workFullSkillIds, sole: hasOutcomeQuota('FB.7.2.1', 1) });
        }
        if (isG5V8980 && hasOutcomeQuota('FB.5.2.1')) {
            mandatoryFilters.push({ oid: 'FB.5.2.1', set: g5ScaleReadingIds, sole: hasOutcomeQuota('FB.5.2.1', 1) });
        }
        const g6CnsModelIds = new Set(['FB636-A-E01-D3', 'FB636-A-E02-D3', 'FB636-V1-E02-D2', 'FB636-A-M02', 'FB636-A-H01']);
        if (isG6Rev92 && hasOutcomeQuota('FB.6.3.6', 1)) {
            mandatoryFilters.push({ oid: 'FB.6.3.6', set: g6CnsModelIds, sole: true });
        }
        const applySoleFilter = (pool) => pool.filter(q => {
            for (const f of mandatoryFilters) {
                if (f.sole && q.outcome_id === f.oid && !f.set.has(q.id)) return false;
            }
            return true;
        });
        const eligible = applySoleFilter(QUESTIONS);
        let selected = selectGrade7Exam({
            questions: eligible,
            quota,
            historyStats: question => getQuestionHistoryStats(question, history),
            visualTarget,
            isMeaningfulVisual: hasReviewedQuestionVisual
        });
        // Multi-quota mandatory skill guarantee: if any multi-quota outcome missed its required full-skill set, restrict that outcome to its full-skill set (preserving quota & 100p)
        const missedMulti = mandatoryFilters.filter(f => !f.sole && !selected.questions.some(q => q.outcome_id === f.oid && f.set.has(q.id)));
        if (missedMulti.length) {
            const strictEligible = eligible.filter(q => {
                for (const f of missedMulti) {
                    if (q.outcome_id === f.oid && !f.set.has(q.id)) return false;
                }
                return true;
            });
            try {
                const retry = selectGrade7Exam({
                    questions: strictEligible,
                    quota,
                    historyStats: question => getQuestionHistoryStats(question, history),
                    visualTarget,
                    isMeaningfulVisual: hasReviewedQuestionVisual
                });
                if (retry.questions.length === targetCount) selected = retry;
            } catch (_) {
                // Fallback: strongly penalize non-full-skill items of the missing outcome so at least one full-skill item is guaranteed
                const boostStats = question => {
                    const st = getQuestionHistoryStats(question, history);
                    const mf = missedMulti.find(f => f.oid === question.outcome_id);
                    if (mf) {
                        return mf.set.has(question.id) ? { ...st, count: 0, last: 0 } : { ...st, count: 999, last: Date.now() + 999999 };
                    }
                    return st;
                };
                const retry2 = selectGrade7Exam({
                    questions: eligible,
                    quota,
                    historyStats: boostStats,
                    visualTarget,
                    isMeaningfulVisual: hasReviewedQuestionVisual
                });
                if (retry2.questions.length === targetCount) selected = retry2;
            }
            // Final deterministic guarantee across ALL mandatoryFilters: swap in a compatible full-skill root and re-assign exact 100p recorded points
            for (const f of mandatoryFilters) {
                if (selected.questions.some(q => q.outcome_id === f.oid && f.set.has(q.id))) continue;
                const candidates = eligible.filter(q => q.outcome_id === f.oid && f.set.has(q.id));
                let swapped = false;
                for (const sameDiffOnly of [true, false]) {
                    for (let qi = 0; qi < selected.questions.length && !swapped; qi++) {
                        const cur = selected.questions[qi];
                        if (cur.outcome_id !== f.oid) continue;
                        const others = selected.questions.filter((_, idx) => idx !== qi);
                        for (const repl of candidates) {
                            if (sameDiffOnly && repl.difficulty !== cur.difficulty) continue;
                            if (others.some(o => o.id === repl.id || (o.incompatible_with || []).includes(repl.id) || (repl.incompatible_with || []).includes(o.id))) continue;
                            const trial = [...selected.questions];
                            trial[qi] = repl;
                            let newPts = null;
                            try { newPts = assignRecordedExamPoints(trial, 100); } catch (_) { newPts = null; }
                            if (newPts) {
                                selected = { ...selected, questions: trial, questionPoints: newPts };
                                swapped = true;
                                break;
                            }
                        }
                    }
                    if (swapped) break;
                }
            }
        }
        if (selected.questions.length !== targetCount) throw new Error('Senaryonun soru kotası tamamlanamadı.');
        if (isG6Rev92) {
            const actualVis = selected.questions.filter(hasReviewedQuestionVisual).length;
            if (actualVis < visualTarget) {
                throw new Error(`6. sınıf görsel kotası sağlanamadı (${actualVis}/${visualTarget}).`);
            }
        }
        const timestamp = Math.max(Date.now(), ...Object.values(history).map(item => (Number(item?.last) || 0) + 1));
        for (const question of selected.questions) {
            const previous = history[question.id];
            history[question.id] = {count: (Number(previous?.count) || 0) + 1, last: timestamp, repeat_key: question.repeat_key || null};
        }
        selected.questions.sort((a, b) =>
            OUTCOME_ORDER.indexOf(a.outcome_id) - OUTCOME_ORDER.indexOf(b.outcome_id) || a.id.localeCompare(b.id));
        return { ...selected, cycle: profiles[profileName]?.cycles ? run % profiles[profileName].cycles.length : null };
    }
    const maxExistingLast = Object.values(history || {}).reduce((max, item) => Math.max(max, Number(item?.last) || 0), 0);
    const now = Math.max(Date.now(), maxExistingLast + 1);

    const slots = [];
    for (const allocation of scenario.allocation) {
        for (const diff of ['easy', 'medium', 'hard']) {
            const countNeeded = quota[allocation.outcome_id]?.[diff] || 0;
            if (countNeeded <= 0) continue;
            const pool = QUESTIONS.filter(q => q.outcome_id === allocation.outcome_id && q.difficulty === diff)
                .map(q => {
                    const stats = getQuestionHistoryStats(q, history);
                    return {
                        q,
                        count: stats.count,
                        last: stats.last,
                        tie: Math.random()
                    };
                })
                .sort((a, b) => a.count - b.count || a.last - b.last || a.tie - b.tie);
            for (let i = 0; i < countNeeded; i++) slots.push(pool);
        }
    }

    const numSlots = slots.length;
    const minRemRepeats = new Array(numSlots + 1).fill(0);
    const minRemCount = new Array(numSlots + 1).fill(0);
    for (let i = numSlots - 1; i >= 0; i--) {
        const first = slots[i][0];
        minRemRepeats[i] = minRemRepeats[i + 1] + (first && first.count > 0 ? 1 : 0);
        minRemCount[i] = minRemCount[i + 1] + (first ? first.count : 0);
    }

    const current = [];
    let bestResult = null;
    let bestRepeats = Infinity;
    let bestTotalCount = Infinity;
    let bestMaxCount = Infinity;
    let bestTotalLast = Infinity;
    let nodesVisited = 0;
    const MAX_NODES = 12000;

    const compatible = q => current.every(other => other.id !== q.id &&
        (!q.family_id || q.family_id !== other.family_id) &&
        !(q.incompatible_with || []).includes(other.id) && !(other.incompatible_with || []).includes(q.id));

    function search(index, curRepeats, curTotalCount, curMaxCount, curTotalLast) {
        if (nodesVisited >= MAX_NODES) return;
        if (curRepeats + minRemRepeats[index] > bestRepeats) return;
        if (curRepeats + minRemRepeats[index] === bestRepeats && curTotalCount + minRemCount[index] > bestTotalCount) return;

        if (index === numSlots) {
            if (current.length !== targetCount) return;
            const isBetter =
                curRepeats < bestRepeats ||
                (curRepeats === bestRepeats && curTotalCount < bestTotalCount) ||
                (curRepeats === bestRepeats && curTotalCount === bestTotalCount && curMaxCount < bestMaxCount) ||
                (curRepeats === bestRepeats && curTotalCount === bestTotalCount && curMaxCount === bestMaxCount && curTotalLast < bestTotalLast);
            if (isBetter) {
                bestResult = [...current];
                bestRepeats = curRepeats;
                bestTotalCount = curTotalCount;
                bestMaxCount = curMaxCount;
                bestTotalLast = curTotalLast;
            }
            return;
        }

        nodesVisited++;
        for (const item of slots[index]) {
            if (bestRepeats === 0) return;
            const q = item.q;
            if (!compatible(q)) continue;
            current.push(q);
            const nextRepeats = curRepeats + (item.count > 0 ? 1 : 0);
            const nextTotalCount = curTotalCount + item.count;
            const nextMaxCount = Math.max(curMaxCount, item.count);
            const nextTotalLast = curTotalLast + item.last;
            search(index + 1, nextRepeats, nextTotalCount, nextMaxCount, nextTotalLast);
            current.pop();
            if (bestRepeats === 0) return;
        }
    }

    search(0, 0, 0, 0, 0);
    if (!bestResult) throw new Error('Yasak çiftler ve senaryo kotalarıyla uyumlu tam set bulunamadı. Mevcut çalışma korundu.');

    const result = bestResult;
    let repeats = 0;
    for (const q of result) {
        const stats = getQuestionHistoryStats(q, history);
        if (stats.count > 0) repeats++;
        const prev = history[q.id] || { count: 0, last: 0 };
        history[q.id] = {
            count: prev.count + 1,
            last: now,
            repeat_key: q.repeat_key || null
        };
    }

    // Soruları OUTCOME_ORDER ve müfredat sırasına göre düzenle
    result.sort((a, b) => {
        const oA = OUTCOME_ORDER.indexOf(a.outcome_id);
        const oB = OUTCOME_ORDER.indexOf(b.outcome_id);
        const idxA = oA === -1 ? 999 : oA;
        const idxB = oB === -1 ? 999 : oB;
        if (idxA !== idxB) return idxA - idxB;
        return (a.id || '').localeCompare(b.id || '');
    });

    const conf = profiles[profileName];
    return {
        questions: result,
        repeats,
        cycle: conf?.cycles ? (run % conf.cycles.length) : null
    };
}

// --- YAŞAM DÖNGÜSÜ (Lifecycle API) ---
export function prepareModuleEntry() {
    setScopeControlsReady(false);
    syncSharedHistoryOnly();
    // Modüle yeni girişte DAİMA sınıf/yazılı/senaryo seçimi (scope) ekranı açılır.
    state.currentStep = 'scope';
    state.hasSelectedScope = false;
    setupPracticeNewMode = false;
    currentPrintMode = 'blank';
    lastPrintedAttemptId = null;
    state.returnToSummary = false;
    state.reviewingEval = false;
    state.studyMode = 'free';
    const activeRev = getActiveContentRevision();
    if (loadedRevision !== activeRev && resolvedDataCache.has(activeRev)) {
        applyLoadedData(activeRev, resolvedDataCache.get(activeRev));
    }
}

export async function openExamView(options = {}) {
    setScopeControlsReady(false);
    const openToken = ++examOpenToken;
    lastOpenExamOptions = options || {};
    const sceneYazili = $('scene-yazili');
    if (sceneYazili) {
        sceneYazili.removeAttribute('inert');
        sceneYazili.removeAttribute('aria-hidden');
        sceneYazili.classList.remove('is-hidden');
    }
    syncSharedHistoryOnly();

    let targetRevision = getActiveContentRevision();
    if (options.route) {
        const rStep = options.route.step;
        const a = state.attempt;
        const validRouteAttempt = a && (!options.route.attempt || options.route.attempt === a.routeKey);
        if (['practice', 'eval', 'summary'].includes(rStep) && validRouteAttempt) {
            targetRevision = a.contentRevision || '1';
        } else if (rStep === 'study') {
            if (validRouteAttempt && (options.route.studyOutcome || (options.route.mode === 'review' && a.finished))) {
                targetRevision = a.contentRevision || '1';
            } else {
                targetRevision = state.activeStudyRevision || state.savedStudy?.contentRevision || getActiveContentRevision();
            }
        }
    }

    const ok = await loadData(targetRevision);
    if (!ok || openToken !== examOpenToken || !isExamSceneActive()) return;

    if (!isInitialized) {
        isInitialized = true;
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) stopAnimation();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const printModal = $('exam-print-preview-modal');
                    if (printModal && printModal.classList.contains('is-open')) {
                        e.preventDefault();
                        closePrintPreview();
                        return;
                    }
                    const studyView = $('exam-view-study');
                    if (studyView && studyView.classList.contains('fullscreen-study-active')) {
                        exitStudyFullscreen();
                    }
                    return;
                }

                // Ders çalışma ekranında klavye ile önceki/sonraki kart geçişi (input/textarea odağı yokken)
                const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
                if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;

                if (state.currentStep === 'study') {
                    if (e.key === 'ArrowRight') {
                        const nextBtn = $('exam-card-next');
                        if (nextBtn && !nextBtn.disabled) {
                            e.preventDefault();
                            nextBtn.click();
                        }
                    } else if (e.key === 'ArrowLeft') {
                        const prevBtn = $('exam-card-prev');
                        if (prevBtn && !prevBtn.disabled) {
                            e.preventDefault();
                            prevBtn.click();
                        }
                    }
                }
            });
            ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
                document.addEventListener(evt, () => {
                    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                    if (isFs && (document.fullscreenElement || document.webkitFullscreenElement)?.id === 'exam-view-study') {
                        $('exam-view-study').dataset.fullscreenMode = 'native';
                        if (pendingQuickFsAnchor && Date.now() < pendingQuickFsAnchor.until) {
                            const qp = $('exam-card-article');
                            if (qp) applyQuickAnchorScroll(qp, pendingQuickFsAnchor.anchor);
                        }
                    } else if (!isFs && $('exam-view-study')?.dataset.fullscreenMode === 'native') {
                        exitStudyFullscreen();
                    }
                });
            });

            document.addEventListener('click', (e) => {
                const picker = $('practice-q-picker-dropdown');
                const btn = $('btn-practice-q-picker');
                if (picker && !picker.classList.contains('is-hidden')) {
                    if (!picker.contains(e.target) && (!btn || !btn.contains(e.target))) {
                        picker.classList.add('is-hidden');
                        if (btn) {
                            btn.classList.remove('active');
                            btn.setAttribute('aria-expanded', 'false');
                        }
                    }
                }
            });

            window.addEventListener('orientationchange', () => {
                applyStudyPlanState();
            });
            window.addEventListener('resize', () => {
                applyStudyPlanState();
            });
        }
    }

    saveState();
    if (options.entry) {
        // Açık yeni giriş (ana sayfadan veya başka modülden): DAİMA scope ekranı açılır
        state.currentStep = 'scope';
        state.hasSelectedScope = false;
        goToStep('scope', { replace: true });
    } else if (options.intent === 'popstate' && options.route) {
        // Tarayıcı geri / ileri geçmişi: gerçek rota adımı geri yüklenir
        restoreExamRoute(options.route);
    } else if (options.intent === 'reload' && restoreStudyOnlyContext(state.studyOnlyContext)) {
        state.hasSelectedScope = true;
        goToStep('study', { replace: true });
    } else if (options.intent === 'reload' || (options.route && options.route.step === 'scope')) {
        // Normal deneme ve çalışma soğuk açılışta kapsam ekranından başlar.
        state.currentStep = 'scope';
        state.hasSelectedScope = false;
        goToStep('scope', { replace: true });
    } else if (options.route) {
        restoreExamRoute(options.route);
    } else {
        goToStep('scope', { replace: true });
    }
}

export function closeExamView() {
    examOpenToken++;
    examRetryToken++;
    examLoadRetryInFlight = false;
    saveProgress();
    stopAnimation();
    stopExamCountdown(true);
    closePrintPreview();
    exitStudyFullscreen();
    state.currentStep = 'scope';
    state.hasSelectedScope = false;
    setupPracticeNewMode = false;
    state.returnToSummary = false;
    state.reviewingEval = false;
    state.studyMode = 'free';
    saveState();
    const scene = $('scene-yazili');
    if (scene) {
        clearExamLoadError(scene);
        scene.classList.remove('study-active', 'practice-active', 'eval-active', 'summary-active', 'choice-active');
        scene.classList.add('is-hidden');
        scene.setAttribute('aria-hidden', 'true');
        scene.setAttribute('inert', '');
        scene.querySelectorAll('.exam-step-view').forEach(v => {
            v.classList.add('is-hidden');
            v.setAttribute('aria-hidden', 'true');
            v.setAttribute('inert', '');
            v.style.display = 'none';
        });
    }
}

// ==========================================================================
// V8.9.9: YAZILIYA HAZIRLIK PROVA GEÇMİŞİ VE PROFİL DERİN BAĞLANTI API'LERİ
// ==========================================================================
export const EXAM_ATTEMPTS_HISTORY_KEY = 'fenupx_exam_attempts_history';

export function getExamAttemptsHistory() {
    try {
        const raw = examLocal.getItem(EXAM_ATTEMPTS_HISTORY_KEY);
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr) && arr.length > 0) return arr;
        }
    } catch (_) {}

    // Fallback: fenupx_last_exam_summary
    try {
        const rawSum = examLocal.getItem('fenupx_last_exam_summary');
        if (rawSum) {
            const sum = JSON.parse(rawSum);
            if (sum && (sum.completed === true || sum.status === 'completed') && Number.isFinite(sum.score)) {
                return [{
                    id: 'legacy_last_summary',
                    timestamp: Date.now(),
                    date: sum.date || new Date().toLocaleDateString('tr-TR'),
                    grade: ['5','6','7'].includes(String(sum.grade)) ? String(sum.grade) : null,
                    term: String(sum.term)==='1' ? '1' : null,
                    examNum: ['1','2'].includes(String(sum.examNum)) ? String(sum.examNum) : null,
                    scenario: /^Senaryo [1-6]$/.test(sum.scenario||'') ? sum.scenario : null,
                    scenarioId: /^senaryo-[1-6]$/.test(sum.scenarioId||'') ? sum.scenarioId : null,
                    status: 'completed',
                    score: Number(sum.score) || 0,
                    maxScore: Number(sum.maxScore) || 100,
                    evaluationType: 'Öz değerlendirme',
                    missingOutcomes: Array.isArray(sum.missingOutcomes) ? sum.missingOutcomes : [],
                    missedCards: []
                }];
            }
        }
    } catch (_) {}

    return [];
}

export function saveExamAttemptToHistory(attemptRecord) {
    if (!attemptRecord || !attemptRecord.id) return false;
    syncSharedHistoryOnly();
    if (state.deletedAttemptRouteKeys?.[String(attemptRecord.id)]) return false;
    try {
        let history = [];
        const raw = examLocal.getItem(EXAM_ATTEMPTS_HISTORY_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) history = parsed;
        }

        const existingIdx = history.findIndex(h => h.id === attemptRecord.id);
        if (existingIdx !== -1) {
            history[existingIdx] = { ...history[existingIdx], ...attemptRecord };
        } else {
            history.unshift(attemptRecord);
        }

        if (history.length > 20) {
            history = history.slice(0, 20);
        }

        examLocal.setItem(EXAM_ATTEMPTS_HISTORY_KEY, JSON.stringify(history));
        return true;
    } catch (e) {
        console.warn('saveExamAttemptToHistory hatası:', e);
        return false;
    }
}

export async function openStudyCardFromProfile(cardId, outcomeId) {
    const profModal = document.getElementById('profile-modal');
    if (profModal) profModal.classList.add('is-hidden');

    const sceneYazili = $('scene-yazili');
    const homeScene = (window.scenes && window.scenes.home) || $('scene-home');
    if (sceneYazili) {
        sceneYazili.removeAttribute('inert');
        sceneYazili.removeAttribute('aria-hidden');
        sceneYazili.classList.remove('is-hidden');
    }
    syncSharedHistoryOnly();

    const owner = identity();
    const latest = getExamAttemptsHistory()[0];
    const grade = String(latest?.grade || '');
    const scenario = String(latest?.scenario || '').match(/^Senaryo\s+([1-6])$/i)?.[1];
    const examNum = String(latest?.examNum || '');
    const valid = ['5','6','7'].includes(grade) && String(latest?.term) === '1' &&
        ['1','2'].includes(examNum) && !!scenario && outcomeId?.startsWith('FB.'+grade+'.');
    if (!valid) {
        alert('Kayıtlı provanın kapsamı doğrulanamadı. Senaryonu yeniden seçebilirsin.');
        if (homeScene && sceneYazili) window.switchScene?.(homeScene, sceneYazili);
        goToStep('scope');
        return;
    }
    state.selectedGrade = grade;
    state.selectedExam = examNum;
    state.selectedScenario = scenario;
    const targetRev = grade==='5' ? GRADE5_CONTENT_REVISION : grade==='6' ? GRADE6_CONTENT_REVISION : CONTENT_REVISION;
    const ok = await loadData(targetRev);
    if (!ok || !identityIs(owner)) return;
    syncScenarioData();
    if (!getActiveScenario() || !CARDS.some(c=>c.outcome_id===outcomeId)) {
        alert('Bu konu bağlantısı mevcut senaryoda bulunamadı. Senaryonu yeniden seçebilirsin.');
        if (homeScene && sceneYazili) window.switchScene?.(homeScene, sceneYazili);
        goToStep('scope');
        return;
    }
    if (!CARDS.some(c=>c.id===cardId && c.outcome_id===outcomeId)) cardId='';
    let targetIdx = -1;
    if (cardId && CARDS && CARDS.length > 0) {
        targetIdx = CARDS.findIndex(c => c.id === cardId);
    }
    if (targetIdx === -1 && outcomeId && CARDS && CARDS.length > 0) {
        targetIdx = CARDS.findIndex(c => c.outcome_id === outcomeId);
    }
    if (quickPilot()) {
        syncScenarioData();
        targetIdx = resolveQuickTarget(cardId, outcomeId);
        state.quickOutcome = CARDS[targetIdx]?.outcome_id || '';
        state.studyModeChosen = true;
        state.studyDepth = 'quick';
        quickFallback = targetIdx < 0;
        state.studySessionIsFresh = targetIdx < 0;
        if (targetIdx < 0) alert('Bağlantı bu senaryoda bulunamadı. Tüm çıktılardan konu seçebilirsin.');
        state.studyCardIdx = Math.max(0, targetIdx);
    }
    if (targetIdx === -1) targetIdx = 0;

    state.hasSelectedScope = true;
    state.currentStep = 'study';
    state.studyMode = 'free';
    state.returnToSummary = false;

    if (typeof window.switchScene === 'function' && sceneYazili && homeScene) {
        window.switchScene(homeScene, sceneYazili);
    }

    goToStep('study', { cardIdx: targetIdx });
}

export async function openExamAttemptFromProfile(attemptId) {
    const profModal = document.getElementById('profile-modal');
    if (profModal) profModal.classList.add('is-hidden');

    const sceneYazili = $('scene-yazili');
    const homeScene = (window.scenes && window.scenes.home) || $('scene-home');
    if (sceneYazili) {
        sceneYazili.removeAttribute('inert');
        sceneYazili.removeAttribute('aria-hidden');
        sceneYazili.classList.remove('is-hidden');
    }
    syncSharedHistoryOnly();

    if (attemptId && state.attempt?.routeKey !== attemptId) {
        const durableMatch = state.attemptsByRouteKey?.[attemptId] || (() => {
            try {
                const raw = examLocal.getItem(STORAGE_KEY);
                return raw ? JSON.parse(raw)?.attemptsByRouteKey?.[attemptId] : null;
            } catch (_) { return null; }
        })();
        if (durableMatch && Array.isArray(durableMatch.ids)) {
            state.attempt = structuredClone(durableMatch);
            saveState();
        }
    }

    if (!attemptId || state.attempt?.routeKey !== attemptId) {
        alert('Bu eski provanın ayrıntılı kaydı bulunamadı. Özet sonucu Profilim’de saklıdır.');
        if (homeScene && sceneYazili) window.switchScene?.(homeScene, sceneYazili);
        goToStep('scope');
        return;
    }
    const owner = identity();
    const targetRev = state.attempt?.contentRevision || getActiveContentRevision();
    const ok = await loadData(targetRev);
    if (!ok || !identityIs(owner) || state.attempt?.routeKey !== attemptId) return;
    resumeAttemptScope(state.attempt);
    state.hasSelectedScope = true;
    if (typeof window.switchScene === 'function' && sceneYazili && homeScene) {
        window.switchScene(homeScene, sceneYazili);
    }
    goToStep('summary');
}

// Global Window Erişimi
if (typeof window !== 'undefined') {
    window.addEventListener('storage', event => {
        if (event.key === scopedKey(STORAGE_KEY)) syncSharedHistoryOnly();
    });
    window.FenUpExam = {
        prepareModuleEntry,
        openExamView,
        getRoute,
        saveProgress,
        hasSavedProgress,
        clearSavedProgress,
        openLightbox,
        closeLightbox,
        closeExamView,
        goToStep,
        renderStudy,
        renderAdminQuestionReview,
        refreshAdminQuestionCount,
        openPrintPreview,
        openStudyPrintPreview,
        setStudyDepth,
        hasComprehensiveStudy,
        getActiveComprehensiveOutcomes,
        closePrintPreview,
        downloadExamPdf,
        generateExamPdfBlob: mode => generateExamPdfBlob(getAttemptQuestions(state.attempt), state.attempt, mode),
        calculateQuestionPoints,
        distributeCriteriaPoints,
        ensureAttemptCriteriaMap,
        getQuestionScore,
        reEvaluateWithCriteria,
        getPartialScore,
        setExamTimerRemaining,
        SCORING_POLICY,
        toggleStudyPlan,
        applyStudyPlanState,
        toggleStudyFullscreen,
        enterStudyFullscreen,
        exitStudyFullscreen,
        selectQuestions,
        getScenarioQuota,
        getProfileTotals,
        getActiveScenario,
        getActiveGrade,
        getActiveContentRevision,
        getQuestionHistoryStats,
        questionVisualHtml,
        formatSampleAnswerWithHighlights,
        getQuestionSampleAnswer,
        SAMPLE_ANSWERS_V7,
        getPrintMode: () => currentPrintMode,
        getState: () => state,
        setGrade: async (grade) => {
            const g = String(grade);
            state.selectedGrade = (g === '5' || g === '6') ? g : '7';
            const rev = getActiveContentRevision();
            if (!await loadData(rev, false) || rev !== getActiveContentRevision()) return;
            syncScenarioData();
            saveState();
        },
        setScenario: (sc) => {
            state.selectedScenario = sc;
            syncScenarioData();
            saveState();
        },
        getCards: () => CARDS,
        getQuestions: () => QUESTIONS,
        getAttemptQuestions: () => getAttemptQuestions(state.attempt),
        selectCurrentOyss,
        getOyssScenarios: () => ({ first: selectableOyssScenarios(1), second: selectableOyssScenarios(2) }),
        getAllQuestions: () => (DATA?.allQuestions || DATA?.questions || QUESTIONS),
        OUTCOME_ORDER,
        syncScenarioData,
        initScratchpad,
        toggleScratchpad,
        getExamAttemptsHistory,
        saveExamAttemptToHistory,
        openStudyCardFromProfile,
        openExamAttemptFromProfile
    };
}

// ==========================================================================
// V8.9.0: AKILLI TAHTA (ETAP) ÇİZİM VE KARALAMA TAHTASI MODÜLÜ
// ==========================================================================

let scratchpadState = {
    isOpen: false,
    color: '#2d3436',
    size: 2,
    isEraser: false,
    isDrawing: false,
    lastX: 0,
    lastY: 0
};

export function toggleScratchpad(forceOpen) {
    const container = $('scratchpad-container');
    const btnToggle = $('btn-toggle-scratchpad');
    if (!container) return;

    const shouldOpen = (typeof forceOpen === 'boolean') 
        ? forceOpen 
        : (container.style.display === 'none' || container.classList.contains('is-hidden'));

    if (shouldOpen) {
        container.style.display = 'block';
        container.classList.remove('is-hidden');
        if (btnToggle) btnToggle.classList.add('active');
        scratchpadState.isOpen = true;
        resizeScratchpadCanvas();
    } else {
        container.style.display = 'none';
        container.classList.add('is-hidden');
        if (btnToggle) btnToggle.classList.remove('active');
        scratchpadState.isOpen = false;
        scratchpadState.isDrawing = false;
    }
}

if (typeof window !== 'undefined') {
    window.toggleScratchpad = toggleScratchpad;
}

function resizeScratchpadCanvas() {
    const canvas = $('scratchpad-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const wrapper = canvas.parentElement;
    const newWidth = (wrapper && wrapper.clientWidth) ? wrapper.clientWidth : 800;
    const newHeight = 400;

    let tempCanvas = null;
    if (canvas.width > 0 && canvas.height > 0) {
        tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tCtx = tempCanvas.getContext('2d');
        if (tCtx) tCtx.drawImage(canvas, 0, 0);
    }

    canvas.width = newWidth;
    canvas.height = newHeight;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (tempCanvas) {
        ctx.drawImage(tempCanvas, 0, 0);
    }
}

export function initScratchpad() {
    const btnToggle = $('btn-toggle-scratchpad');
    const container = $('scratchpad-container');
    const canvas = $('scratchpad-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (btnToggle) {
        btnToggle.onclick = (e) => {
            e.preventDefault();
            toggleScratchpad();
        };
    }

    function getPointerPos(evt) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / (rect.width || 1);
        const scaleY = canvas.height / (rect.height || 1);
        const clientX = (evt.clientX !== undefined) 
            ? evt.clientX 
            : (evt.touches && evt.touches[0] ? evt.touches[0].clientX : 0);
        const clientY = (evt.clientY !== undefined) 
            ? evt.clientY 
            : (evt.touches && evt.touches[0] ? evt.touches[0].clientY : 0);
        return [
            (clientX - rect.left) * scaleX,
            (clientY - rect.top) * scaleY
        ];
    }

    function startDrawing(x, y) {
        scratchpadState.isDrawing = true;
        scratchpadState.lastX = x;
        scratchpadState.lastY = y;
        drawStroke(x, y);
    }

    function drawStroke(x, y) {
        if (!scratchpadState.isDrawing) return;
        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (scratchpadState.isEraser) {
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 26;
        } else {
            ctx.strokeStyle = scratchpadState.color;
            ctx.lineWidth = scratchpadState.size;
        }

        ctx.moveTo(scratchpadState.lastX, scratchpadState.lastY);
        ctx.lineTo(x, y);
        ctx.stroke();

        scratchpadState.lastX = x;
        scratchpadState.lastY = y;
    }

    function stopDrawing() {
        scratchpadState.isDrawing = false;
    }

    canvas.addEventListener('mousedown', (e) => {
        const [x, y] = getPointerPos(e);
        startDrawing(x, y);
    });
    canvas.addEventListener('mousemove', (e) => {
        const [x, y] = getPointerPos(e);
        drawStroke(x, y);
    });
    window.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (e.touches && e.touches.length > 0) {
            const [x, y] = getPointerPos(e);
            startDrawing(x, y);
        }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (e.touches && e.touches.length > 0) {
            const [x, y] = getPointerPos(e);
            drawStroke(x, y);
        }
    }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        stopDrawing();
    }, { passive: false });

    canvas.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        stopDrawing();
    }, { passive: false });

    if (container) {
        const colorBtns = container.querySelectorAll('.scratchpad-color-btn');
        colorBtns.forEach(btn => {
            btn.onclick = () => {
                colorBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                scratchpadState.color = btn.dataset.color || '#2d3436';
                scratchpadState.isEraser = false;
                const eraserBtn = $('scratchpad-btn-eraser');
                if (eraserBtn) eraserBtn.classList.remove('active');
            };
        });

        const sizeBtns = container.querySelectorAll('.scratchpad-size-btn');
        sizeBtns.forEach(btn => {
            btn.onclick = () => {
                sizeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                scratchpadState.size = Number(btn.dataset.size) || 2;
            };
        });

        const eraserBtn = $('scratchpad-btn-eraser');
        if (eraserBtn) {
            eraserBtn.onclick = () => {
                scratchpadState.isEraser = !scratchpadState.isEraser;
                eraserBtn.classList.toggle('active', scratchpadState.isEraser);
                if (scratchpadState.isEraser) {
                    colorBtns.forEach(b => b.classList.remove('active'));
                } else {
                    const activeColorBtn = container.querySelector(`.scratchpad-color-btn[data-color="${scratchpadState.color}"]`);
                    if (activeColorBtn) activeColorBtn.classList.add('active');
                }
            };
        }

        const clearBtn = $('scratchpad-btn-clear');
        if (clearBtn) {
            clearBtn.onclick = () => {
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            };
        }

        const closeBtn = $('scratchpad-btn-close');
        if (closeBtn) {
            closeBtn.onclick = () => {
                toggleScratchpad(false);
            };
        }
    }

    window.addEventListener('resize', () => {
        if (scratchpadState.isOpen) {
            resizeScratchpadCanvas();
        }
    });

    resizeScratchpadCanvas();
}

if (typeof window !== 'undefined') {
    window.initScratchpad = initScratchpad;
}

// Global Lightbox Dinleyicileri (V8.0)
if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
        const target = e.target.closest('[data-lightbox-src], .exam-qimage, .exam-visualbox img');
        if (target && !target.closest('#exam-lightbox-modal')) {
            const src = target.getAttribute('data-lightbox-src') || target.getAttribute('src');
            const alt = target.getAttribute('data-lightbox-alt') || target.getAttribute('alt') || '';
            const caption = target.getAttribute('data-lightbox-caption') || target.closest('.exam-qimage-box')?.querySelector('.exam-qimage-caption')?.textContent || '';
            const isCardVisual = !!target.closest('.exam-visualbox');
            const sourceLegend = target.closest('.comp-figure')?.querySelector('figcaption')
                || target.closest('.exam-visualbox')?.querySelector('.quick-visual-labels');
            const legend = sourceLegend ? document.createElement('div') : null;
            if (legend) {
                legend.className = 'exam-lightbox-legend';
                legend.append(...Array.from(sourceLegend.childNodes, node => node.cloneNode(true)));
            }
            if (src) {
                e.preventDefault();
                openLightbox(src, alt, legend && target.closest('.comp-figure') ? '' : caption, { trigger: target.matches('button') ? target : undefined, darkBg: isCardVisual || Boolean(target.closest('.comp-figure') && /\/v8\.9\.78\/g7-(?:731-digest-villus|736-resp-organs)-dark\.svg(?:\?|$)/.test(src)), legend });
            }
        }
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Tab') {
            const modal = $('exam-lightbox-modal');
            if (modal && !modal.classList.contains('is-hidden') && modal.style.display !== 'none') {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (e.key === 'Escape') closeLightbox();
                else $('btn-lightbox-close')?.focus();
            }
        }
    }, true);

    const initLightbox = () => {
        const lbModal = $('exam-lightbox-modal');
        if (lbModal) {
            lbModal.addEventListener('click', (e) => {
                if (e.target === lbModal) {
                    closeLightbox();
                }
            });
        }
        const lbClose = $('btn-lightbox-close');
        if (lbClose) {
            lbClose.onclick = closeLightbox;
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLightbox);
    } else {
        initLightbox();
    }
}

// Sayfa ilk yüklendiğinde kapsam butonunu bağla ve veriyi arka planda önceden getir
if (typeof document !== 'undefined') {
    const initEngine = () => {
        bindScopeContinue();
        // R42: no exam bundle on home, laboratory or league entry.
        // openExamView loads its exact revision on demand; concurrent loads share dataVersions.
        initScratchpad();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEngine);
    } else {
        initEngine();
    }
}

// R31 — targeted teaching-only amendments (not question/rubric data).
function applyStudyContentR31(data) {
    const docs = [...(data.comprehensiveV3?.outcomes || []), ...(data.comprehensiveV3?.study_only_outcomes || [])];
    const doc = oid => docs.find(d => d.outcome_id === oid);
    const quick = oid => data.quickSummaries?.[oid];
    function transform(node, fn) {
        if (typeof node === 'string') return fn(node);
        if (Array.isArray(node)) { node.forEach((v,i) => node[i]=transform(v,fn)); return node; }
        if (node && typeof node === 'object') {
            for (const k of Object.keys(node)) node[k]=transform(node[k],fn);
        }
        return node;
    }
    function forOutcome(oid, fn) { transform(quick(oid),fn); transform(doc(oid),fn); }
    const studyAssetReplacements = {"assets/v8.9.78/g7-722-kinetic-factors-dark.svg":"assets/v8.9.159/study/g7-722-kinetic-factors-light.svg","assets/v8.9.78/g7-722-kinetic-factors-print.svg":"assets/v8.9.159/study/g7-722-kinetic-factors-light.svg","assets/v8.9.77/study/g6-study-632-flower-labeled-alpha.png":"assets/v8.9.159/study/g6-study-632-flower-r31-alpha.png","assets/v8.9.77/study/g6-study-632-flower-labeled-print.png":"assets/v8.9.159/study/g6-study-632-flower-r31-print.png","assets/v8.9.77/study/g6-study-634-butterfly-labeled-alpha.png":"assets/v8.9.159/study/g6-study-634-butterfly-r31-alpha.png","assets/v8.9.77/study/g6-study-634-butterfly-labeled-print.png":"assets/v8.9.159/study/g6-study-634-butterfly-r31-print.png","assets/v8987/g7-714-constellations-5x-dark.svg": "assets/v8.9.159/study/g7-714-constellations-5x-dark.svg", "assets/v8987/g7-714-constellations-5x-paper.svg": "assets/v8.9.159/study/g7-714-constellations-5x-paper.svg", "assets/v8987/g7-734-donation-path-dark.svg": "assets/v8.9.159/study/g7-734-donation-path-dark.svg", "assets/v8987/g7-734-donation-path-paper.svg": "assets/v8.9.159/study/g7-734-donation-path-paper.svg", "assets/v8.9.75/geometry/643-study-parallel-rays-dark.svg": "assets/v8.9.159/study/643-study-parallel-rays-dark.svg", "assets/v8.9.75/geometry/643-study-parallel-rays-paper.svg": "assets/v8.9.159/study/643-study-parallel-rays-paper.svg"};
    function replaceAsset(value){ return studyAssetReplacements[value] || value; }
    for(const oid of ['FB.7.1.4','FB.7.2.2','FB.7.3.4','FB.6.4.3','FB.6.3.2','FB.6.3.4']) forOutcome(oid, replaceAsset);
    for (const key of ['section_visuals','section_additional']) transform(data.grade7VisualDraft?.[key],replaceAsset);
    const q514=quick('FB.5.1.4');
    if(q514?.bullets) q514.bullets.push('Hacim, bir cismin uzayda kapladığı yerdir; cm³ ve m³ ile ifade edilir.');
    forOutcome('FB.6.2.3', s => s.replace('başlangıç noktasından bitiş noktasına yönelen en kısa doğrudur','başlangıç noktasından bitiş noktasına doğru yönlü konum değişimidir; büyüklüğü iki nokta arasındaki düz mesafedir').replace('başlangıçtan bitişe en kısa yönlü uzaklığa bağlıdır','başlangıçtan bitişe doğru yönlü konum değişimine bağlıdır'));
    const d623=doc('FB.6.2.3');
    for(const sec of d623?.sections||[]) for (const row of sec.table?.rows||[]) if(row[0]==='Sabit süratle viraj dönme') row[2]='Başlangıç ve bitiş noktalarına bağlıdır';
    forOutcome('FB.6.3.1', s => s.replace('planarya; denizyıldızında merkezî disk parçası gerekir','planarya; bazı denizyıldızlarında uygun yerden ayrılan parçadan yeni birey oluşabilir'));
    const d631=doc('FB.6.3.1');
    if(d631?.sections?.[1]?.paragraphs) d631.sections[1].paragraphs.push('Bazı denizyıldızlarında uygun yerden ayrılan parçadan yeni birey oluşabilir. Kayıp kolun yeniden oluşması tek başına üreme değildir.');
    forOutcome('FB.6.3.2', s => s.replaceAll('Tozlaşma ve döllenme sonrasında tohum taslağı tohuma, yumurtalık ise meyveye dönüşür.','Tozlaşma ve döllenme sonrasında tohum oluşur; yumurtalık meyveye dönüşebilir.').replaceAll('Dişi organın yumurtalığında, tohum taslağı içinde yumurta hücresi bulunur.','Dişi organın yumurtalığında dişi üreme hücresi oluşur.').replaceAll('Fasulyede tohum taslağı tohuma, yumurtalık meyveye dönüşür.','Fasulyede döllenme sonrası tohum oluşur ve yumurtalık meyveye dönüşür.').replaceAll('Yumurta hücresi yumurtalıktaki tohum taslağında oluşur.','Dişi üreme hücresi yumurtalıkta oluşur.').replaceAll('yumurtalık, tohum taslağı','yumurtalık').replaceAll('Döllenme sonrası tohum taslağı tohuma, yumurtalık meyveye dönüşür.','Döllenme sonrası tohum oluşur; yumurtalık meyveye dönüşebilir.').replaceAll('tohum taslağından tohum gelişimi','tohum gelişimi'));
    const d633=doc('FB.6.3.3');
    if(d633?.sections?.[1]?.paragraphs) d633.sections[1].paragraphs.push('Öğrenciler su (nem) ve uygun sıcaklık etkilerini kontrollü düzeneklerle inceler. Oksijensiz ortam hazırlamazlar; oksijenin etkisini öğretmenin açıklaması ve sunduğu verilerle değerlendirirler.');
    forOutcome('FB.7.3.3', s=>s.replaceAll('akciğer atardamarı','kalpten akciğere giden atardamar').replaceAll('akciğer toplardamarı','akciğerden kalbe dönen toplardamar').replaceAll('Akciğer atardamarı','Kalpten akciğere giden atardamar').replaceAll('Akciğer toplardamarı','Akciğerden kalbe dönen toplardamar'));
    forOutcome('FB.7.3.4', s=>s.replaceAll('Ek çalışma bilgisi: ',''));
    const d734=doc('FB.7.3.4'); if(d734){d734.short_title='Kan ve organ bağışının önemi';if(d734.sections?.[1])d734.sections[1].heading='Kan ve organ bağışı: kurumlar ve toplumsal sorumluluk';}
    if(quick('FB.7.3.4'))quick('FB.7.3.4').title='Kan ve organ bağışının önemi';
    forOutcome('FB.7.1.1',s=>s.replace(' Dünya’ya veri ve görüntü gönderir; Juno gibi bazı sondalar elektrik enerjisini güneş panellerinden sağlar.',' Dünya’ya veri ve görüntü gönderir.').replace(' İstasyonda astronotların süzülmesinin nedeni yer çekiminin yokluğu değil, istasyon ve içindekilerin birlikte serbest düşüşte olmasıdır.',''));
    const a711=doc('FB.7.1.1')?.sections?.find(x=>x.id==='fb711-araclar');
    if(a711?.info_cards)a711.info_cards.push({title:'Astronot, kozmonot ve taykonot',badge:'Uzay görevlileri',text:'Uzaya giden kişilere astronot denir. Rusya’da kozmonot, Çin’de taykonot adları kullanılır. Bu adlar benzer görevi ifade eder.'});
    const a714=doc('FB.7.1.4')?.sections?.find(x=>x.id==='fb714-yasam');
    if(a714?.info_cards)a714.info_cards.push({title:'Kırmızı dev ve kırmızı süperdev',badge:'Genişleyen yıldız',text:'Yaşamının sonuna yaklaşan küçük kütleli yıldız kırmızı deve; büyük kütleli yıldız kırmızı süperdeve dönüşebilir.'},{title:'Beyaz cüce',badge:'Yıldız kalıntısı',text:'Küçük kütleli yıldızın dış katmanları dağıldıktan sonra geride kalan sıcak ve yoğun çekirdektir.'},{title:'Süpernova',badge:'Yıldız patlaması',text:'Büyük kütleli yıldızın yaşamının sonunda gerçekleşebilen çok şiddetli patlamadır.'},{title:'Nötron yıldızı veya kara delik',badge:'İki olası son',text:'Nötron yıldızı çok yoğun bir yıldız kalıntısıdır. Kara delik, çekiminden ışığın bile kaçamadığı bölgedir. Bunlar büyük kütleli yıldızların iki ayrı olası sonudur.'});
    const optics = {
       'FB.6.4.1': {heading:'Yansıma ilkesi, karşılaştırma deneyi ve günlük örnekler', paragraphs:[
          'İlke: Aynı kaynaktan gelen paralel ışınlar düzgün yüzeyde düzenli yansır. Pürüzlü yüzeyde farklı eğimlere çarpan ışınlar farklı doğrultularda yansır.',
          'Deney: Aynı alüminyum folyoyu önce düz, sonra buruşturulmuş durumda aynı ışık kaynağı, konum ve geliş yönüyle incele. Işığın yönlerini ve görüntünün belirginliğini karşılaştır; tek değişen yüzey biçimi olsun.',
          'Günlük örnekler: Durgun ve dalgalı su, düz ve buruşturulmuş folyo gibi davranır. Mat sayfayı okuyabilmemiz de yüzeyden gözümüze ışık ulaştığını gösterir.'
       ]},
       'FB.6.4.2': {heading:'Normal, açılar ve ölçüm kayıtları', paragraphs:[
          'Normal ve açılar: Düz aynada ışığın ulaştığı noktadan yüzeye dik normal çizilir. Gelen ışın, normal ve yansıyan ışın aynı düzlemdedir. Gelme ve yansıma açıları normalden ölçülür.',
          'Örnek kayıt: 20°/20°, 40°/40°, 38°/38° ve 0°/0°. Her ölçüm çiftinde gelme açısı yansıma açısına eşittir. Dik gelen ışın geldiği doğrultudan geri yansır.',
          'Kontrol: Açıölçer merkezi temas noktasında, referans çizgisi normalde olsun. Pürüzlü yüzeyde farklı temas noktalarının kendi normalleri vardır; bu yüzden farklı yönlere yansıma olabilir.'
       ]},
       'FB.6.4.3': {heading:'Ayna türleri, uzaklığa göre gözlem ve kullanım', paragraphs:[
          'Ayna türlerini karşılaştır: Düz aynada görüntü dik ve cisimle aynı boydadır; eşit uzaklıkta görünür. Tümsek aynada görüntü dik ve küçük, görüş alanı geniştir. Çukur aynada yakındaki cisim dik ve büyük görünebilir.',
          'Uzaklığa göre gözlem: Çukur aynada cismi farklı uzaklıklara aldığında baş aşağı görüntü de görülebilir. Görüntü büyük, eşit ya da küçük olabilir; gözlemin sonucunu kaydet. Odak hesabı veya özel ışınla görüntü çizimi yapılmaz.',
          'Kullanım: Düz ayna boy aynası ve periskop; tümsek ayna yol köşesi ve bazı araç yan aynaları; çukur ayna diş veya makyaj aynası ve bazı ışık yansıtıcılarında kullanılır. Ambulans ön yazısının düz dikiz aynasında okunması ayna simetrisiyle ilgilidir. İbnülheysem’in gözleme ve deneye dayanan çalışmaları yansımayı anlamamıza katkı sağlamıştır.'
       ]}
    };
    for (const [oid, change] of Object.entries(optics)) {
      const item=doc(oid); if(item?.sections?.length===1) {
        Object.assign(item.sections[0],change);
        if(item.roadmap?.length===1)item.roadmap[0].label=change.heading;
      }
    }
    forOutcome('FB.7.3.1',s=>s.replace(' Yutarken gırtlak kapağı besinin soluk borusuna kaçmasını önlemeye yardımcı olur.','').replace('Karaciğer safra üretir; safra kesesinde toplanan safra ince bağırsağa gider','Karaciğerin ürettiği safra ince bağırsağa ulaşır'));
}
