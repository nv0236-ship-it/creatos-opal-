import { describe, it, expect } from 'vitest';
import { LocalStorageAdapter } from './local-storage-adapter';
import { CompositeStorageAdapter } from './composite-storage-adapter';
import { SupabaseStorageAdapter } from './supabase-storage-adapter';

describe('Circular Dependency Check', () => {
    it('should instantiate LocalStorageAdapter', () => {
        expect(new LocalStorageAdapter()).toBeDefined();
    });
    it('should instantiate CompositeStorageAdapter', () => {
        expect(new CompositeStorageAdapter()).toBeDefined();
    });
    it('should instantiate SupabaseStorageAdapter', () => {
        expect(new SupabaseStorageAdapter('test-id')).toBeDefined();
    });
});