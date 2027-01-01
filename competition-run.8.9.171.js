import {competitionYear} from './competition-config.js?v=8.9.14';

// The browser sends actions/choices, never a numeric competition score.
export class CompetitionRun {
    constructor(call, uid, storage = localStorage) { this.call=call;this.uid=uid;this.storage=storage;this.legacyKey=`fenupx_competition_pending_${uid}`;this.state=null;this.pending=null;this.requestRevision=0; }
    key(grade, unit, year) { return `fenupx.r43:competition:${encodeURIComponent(this.uid)}:${year}:${grade}:${unit}`; }
    read(grade = this.grade, unit = this.unit, year = this.year ?? competitionYear()) {
        try {
            const current = this.storage.getItem(this.key(grade, unit, year));
            if (current) {
                const pointer = JSON.parse(current);
                const record = this.storage.getItem(this.key(grade, unit, year) + ':' + pointer.attemptId);
                return record ? JSON.parse(record) : pointer;
            }
            const legacy = JSON.parse(this.storage.getItem(this.legacyKey) || 'null');
            return legacy?.uid === this.uid && String(legacy.grade) === String(grade) && Number(legacy.unit) === Number(unit) ? legacy : null;
        } catch { return null; }
    }
    save(key, value) {
        try { this.storage.setItem(key, JSON.stringify(value)); }
        catch { /* The server retains the authoritative attempt and receipt. */ }
    }
    async request(data) {
        const pending={uid:this.uid,grade:this.grade,unit:this.unit,attemptId:this.state?.attemptId || data.attemptId || data.startId,pending:data};
        const {grade, unit, year} = this;
        const key = this.key(grade, unit, year);
        const revision = ++this.requestRevision;
        this.pending = data;
        const requestKey = key + ':' + pending.attemptId;
        this.save(requestKey, pending);
        if (data.action === 'start') this.save(key, pending);
        const state=await this.call('competitionAction',data);
        if (this.requestRevision !== revision) throw new Error('Daha yeni bir yarışma işlemi var.');
        const previous = this.state;
        let next = state;
        if (previous?.attemptId === state.attemptId &&
            (state.index < previous.index || (previous.done && !state.done))) {
            next = await this.call('competitionAction', {action:'state', attemptId:state.attemptId});
            if (this.requestRevision !== revision || next.index < previous.index || (previous.done && !next.done)) {
                throw new Error('Yarışma durumu doğrulanamadı.');
            }
        }
        this.state = next;
        this.pending = null;
        try {
            const record = JSON.parse(this.storage.getItem(requestKey) || 'null');
            if (record?.attemptId === pending.attemptId && JSON.stringify(record.pending) === JSON.stringify(data)) {
                const settled = {...pending, attemptId: next.attemptId, pending: null,
                    settled: Boolean(next.done && next.settlement?.accepted)};
                this.save(key + ':' + next.attemptId, settled);
                const pointer = JSON.parse(this.storage.getItem(key) || 'null');
                if (!pointer || pointer.attemptId === pending.attemptId) this.save(key, settled);
            }
        } catch { /* Unavailable local storage cannot replace a verified result. */ }
        return next;
    }
    async start(grade,unit) {
        this.grade=grade;this.unit=unit;this.year=competitionYear();this.state=null;
        const saved=this.read();
        if(!saved?.settled && saved?.uid===this.uid && saved.grade===grade && saved.unit===unit) {
            return this.request(saved.pending || {action:'state',attemptId:saved.attemptId});
        }
        return this.request({action:'start',grade,unit,startId:crypto.randomUUID()});
    }
    async action(action,extra={}) {
        if(!this.state)throw Error('Yarışma henüz başlatılmadı.');
        const data={action,attemptId:this.state.attemptId,index:this.state.index,...extra,actionId:crypto.randomUUID()};
        if(this.state.question)data.token=this.state.question.token;
        return this.request(data);
    }
    retry() { if(!this.pending)throw Error('Yeniden gönderilecek işlem yok.');return this.request(this.pending); }
}
