let current = Object.freeze({ kind: 'pending', owner: null, epoch: 0 });
const subscribers = new Set();

export const identity = () => current;
export const identityIs = snapshot => current === snapshot;
export function onIdentityChange(callback) {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
}
export function setIdentity(kind, uid) {
    const member = kind === 'member' && typeof uid === 'string' && uid;
    const owner = member ? 'member:' + encodeURIComponent(uid) :
        kind === 'guest' ? 'guest:' + crypto.randomUUID() : null;
    if (kind !== 'guest' && kind === current.kind && owner === current.owner) return current;
    const previous = current;
    current = Object.freeze({ kind, owner, epoch: previous.epoch + 1 });
    for (const callback of subscribers) {
        try { callback(current, previous); }
        catch (error) { console.error('Yerel oturum görünümü yenilenemedi.', error); }
    }
    return current;
}

export function scopedKey(key, scope = current) {
    return scope.owner ? 'fenupx.r43:' + scope.owner + ':' + key : null;
}

export function scopedStore(provider) {
    return {
        getItem(key) {
            const path = scopedKey(key);
            return path ? provider().getItem(path) : null;
        },
        setItem(key, value) {
            const path = scopedKey(key);
            if (!path) throw new Error('Yerel kayıt için oturum seçilmedi.');
            const store = provider();
            store.setItem(path, value);
            if (store.getItem(path) !== String(value)) throw new Error('Yerel kayıt doğrulanamadı.');
        },
        removeItem(key) {
            const path = scopedKey(key);
            if (path) provider().removeItem(path);
        }
    };
}
