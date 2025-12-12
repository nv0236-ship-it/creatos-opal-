// This service requires the 'idb' library to be loaded.
// It is loaded via CDN in index.html.
declare const idb: any;

const DB_NAME = 'CreatosOpalDB';
const DB_VERSION = 1;
export const STORE_NAMES = [
    'userAssets', 'templates', 'presentations', 'brandKits', 'publicTemplates',
    'userProfile', 'userCategories', 'userSvgPresets', 'agentRuleSets'
];

let dbPromise: Promise<any> | null = null;

const getDb = () => {
    if (!dbPromise) {
        if (typeof idb === 'undefined') {
            throw new Error("'idb' library is not available. Make sure it's loaded.");
        }
        dbPromise = idb.openDB(DB_NAME, DB_VERSION, {
            upgrade(db: any) {
                for (const storeName of STORE_NAMES) {
                    if (!db.objectStoreNames.contains(storeName)) {
                        // For stores containing items with an 'id' property, use it as the key.
                        if (['userAssets', 'templates', 'presentations', 'brandKits', 'publicTemplates', 'userSvgPresets', 'agentRuleSets'].includes(storeName)) {
                            db.createObjectStore(storeName, { keyPath: 'id' });
                        } else {
                            // For stores that will hold single blobs of data (like an array or single object)
                            // or simple values, create without a keyPath. These will use explicit keys on put/get.
                            db.createObjectStore(storeName);
                        }
                    }
                }
            },
        });
    }
    return dbPromise;
};

const STORES_WITH_INLINE_KEYS = ['userAssets', 'templates', 'presentations', 'brandKits', 'publicTemplates', 'userSvgPresets', 'agentRuleSets'];

export const writeData = async <T>(storeName: string, data: T[]): Promise<void> => {
    const db = await getDb();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    await store.clear();

    if (STORES_WITH_INLINE_KEYS.includes(storeName)) {
        // These items have an 'id' property used as the keyPath. The key is "in-line".
        await Promise.all(data.map(item => store.put(item)));
    } else {
        // These stores hold a single value (which might be an array or a single object).
        // We use a fixed key (the name of the store itself) as an "out-of-line" key.
        const valueToStore = storeName === 'userProfile' ? data[0] : data;
        if (valueToStore !== undefined) { // Only write if there's something to write
            await store.put(valueToStore, storeName);
        }
    }
    await tx.done;
};

export const readData = async <T>(storeName: string): Promise<T[]> => {
    const db = await getDb();
    
    if (STORES_WITH_INLINE_KEYS.includes(storeName)) {
        // This store contains multiple items, each with its own key.
        return db.getAll(storeName);
    } else {
        // This store contains a single value stored under a fixed key.
        const value = await db.get(storeName, storeName);
        if (value === undefined) {
            return []; // Return empty array if no value is found
        }
        // userProfile is stored as an object, but the app expects an array with one item.
        // Other single-value stores (like userCategories) are already stored as arrays.
        return storeName === 'userProfile' ? [value] : value;
    }
};


export const clearStore = async (storeName: string): Promise<void> => {
    const db = await getDb();
    const tx = db.transaction(storeName, 'readwrite');
    await tx.objectStore(storeName).clear();
    await tx.done;
};