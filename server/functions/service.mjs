import { schoolYear, validGrade, promote, requireCompetition, periodIds } from './policy.mjs';
const student = u => ['student','ogrenci','öğrenci'].includes(u?.role);
const profileRef = (db, uid) => db.doc(`competitionProfiles/${uid}`);
export async function ensureCohort(db, uid, now = new Date()) {
    return db.runTransaction(async tx => {
        const ur=db.doc(`users/${uid}`), cr=profileRef(db,uid);
        const [us,cs]=await Promise.all([tx.get(ur),tx.get(cr)]);
        const u=us.data(); if (!us.exists || !student(u) || !validGrade(String(u.sinif))) throw Error('class-required');
        if (cs.exists) return cs.data();
        const cohort={grade:String(u.sinif),schoolYear:schoolYear(now),graduated:false,initializedAt:now};
        tx.create(cr,cohort); return cohort;
    });
}
export async function correctClass(db, actor, uid, grade, now = new Date()) {
    if (!validGrade(grade)) throw Error('invalid-grade');
    return db.runTransaction(async tx => {
        const ur=db.doc(`users/${uid}`), cr=profileRef(db,uid), ar=db.doc(`users/${actor}`);
        const [as,us,cs]=await Promise.all([tx.get(ar),tx.get(ur),tx.get(cr)]);
        if (as.data()?.role !== 'admin') throw Error('admin-required');
        if (!us.exists || !student(us.data())) throw Error('student-required');
        const year=schoolYear(now);
        if (cs.data()?.graduated) throw Error('graduated-account');
        if (cs.exists && cs.data().schoolYear > year) throw Error('future-cohort');
        tx.update(ur,{sinif:grade,gradeCorrectionRequest:{requestedGrade:grade,status:'approved'}});
        tx.set(cr,{grade,schoolYear:year,graduated:false,correctedAt:now},{merge:true});
        tx.create(db.collection('competitionAudit').doc(),{actor,uid,action:'class-correction',previousGrade:cs.data()?.grade || us.data().sinif || '',grade,schoolYear:year,at:now});
        return {grade,schoolYear:year,oldScoresTransferred:false};
    });
}
export async function promoteOne(db, uid, now = new Date()) {
    const year=schoolYear(now);
    return db.runTransaction(async tx => {
        const cr=profileRef(db,uid), ur=db.doc(`users/${uid}`);
        const [cs,us]=await Promise.all([tx.get(cr),tx.get(ur)]);
        if (!cs.exists || !us.exists || !student(us.data())) return false;
        const next=promote(cs.data(),year); if (!next) return false;
        tx.update(cr,{...next,promotedAt:now});
        // Keep the last valid class on graduated profiles; no grade 9.
        tx.update(ur,{sinif:next.grade,middleSchoolGraduated:next.graduated});
        tx.create(db.collection('competitionAudit').doc(),{uid,action:'annual-promotion',from:cs.data(),to:next,at:now});
        return true;
    });
}
// H7: gate is server-owned and set before the future Istanbul day. No historic recalculation.
export async function settleAttempt(db, uid, input, now = new Date(), {firstCorrectedDay} = {}) {
    const {attemptId}=input || {};
    if (Object.keys(input || {}).some(k=>k!=='attemptId') || !/^[a-zA-Z0-9-]{16,80}$/.test(attemptId || '')) throw Error('invalid-result');
    const submissionId=attemptId;
    const year=schoolYear(now);
    return db.runTransaction(async tx => {
        const ur=db.doc(`users/${uid}`), cr=profileRef(db,uid);
        const attempt=db.doc(`competitionProfiles/${uid}/attempts/${attemptId}`);
        const receipt=db.doc(`competitionProfiles/${uid}/receipts/${submissionId}`);
        const [us,cs,rs,as]=await Promise.all([tx.get(ur),tx.get(cr),tx.get(receipt),tx.get(attempt)]);
        if (!us.exists || !cs.exists || !as.exists || !as.data().done) throw Error('completed-attempt-required');
        const {grade,unit,score,schoolYear:attemptYear}=as.data();
        if (attemptYear!==year) throw Error('year-changed');
        const er=db.doc(`leaderboards/${year}/grades/${grade}/entries/${uid}`);
        const es=await tx.get(er);
        requireCompetition(cs.data(),us.data(),grade,year);
        if(rs.exists) return {accepted:true,delta:0,duplicate:true};
        const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
        const tracker=es.data()?.daily || {date:day,units:{}};
        const daily=tracker.date===day ? tracker : {date:day,units:{}};
        const scores=[...(daily.units[unit] || []),score].sort((a,b)=>b-a).slice(0,3);
        const old=(daily.units[unit] || []).reduce((a,b)=>a+b,0);
        const delta=scores.reduce((a,b)=>a+b,0)-old;
        daily.units[unit]=scores;
        const {weekId,monthId}=periodIds(now);
        const previous=es.data() || {};
        const entry = {weeklyScore:(previous.weekId===weekId ? previous.weeklyScore || 0 : 0)+delta,monthlyScore:(previous.monthId===monthId ? previous.monthlyScore || 0 : 0)+delta,weekId,monthId,isBanned:false,uid,grade,schoolYear:year,nickname:us.data().nickname || '',avatar:us.data().avatar || '',score:(es.data()?.score || 0)+delta,daily,updatedAt:now};
        // Update replaces the complete daily map, unlike merge:true which retains
        // old unit keys at the day boundary. Unrelated fields stay unchanged.
        const corrected = typeof firstCorrectedDay==='string' && /^\d{4}-\d{2}-\d{2}$/.test(firstCorrectedDay) && day>=firstCorrectedDay;
        if (corrected && es.exists) tx.update(er,entry);
        else tx.set(er,entry,{merge:true});
        tx.create(receipt,{grade,schoolYear:year,unit,score,delta,at:now});
        tx.update(attempt,{questionKeys:as.data().questions.map(q=>q.key),questions:[],responses:{},openedAt:null,pausedAt:null,pausedMs:0,compactedAt:now});
        if (delta>0) tx.update(ur,{totalScore:(us.data().totalScore || 0)+delta,[`totalScore_${grade}`]:(us.data()[`totalScore_${grade}`] || 0)+delta});
        return {accepted:true,delta,grade,schoolYear:year};
    });
}
