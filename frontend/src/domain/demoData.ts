export type PiiType = 'EMAIL' | 'PHONE' | 'NAME' | 'ADDRESS' | 'IDENTIFIER' | 'FINANCIAL' | 'OTHER';
export type RelationType = 'FOREIGN_KEY' | 'INFERRED';

export interface TableColumn {
  name: string;
  type: string;
  pii?: PiiType;
  confidence?: number;
}

export interface TableRecord {
  id: string;
  name: string;
  engine: string;
  rows: number | null;
  columns: TableColumn[];
}

export interface RelationRecord {
  id: string;
  from: string;
  to: string;
  label: string;
  type: RelationType;
  confidence: number;
}

export const demoTables: TableRecord[] = [
  { id: 'users', name: 'users', engine: 'MySQL 8', rows: 200, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'external_id', type: 'VARCHAR', pii: 'IDENTIFIER', confidence: 0.88 },
    { name: 'full_name', type: 'VARCHAR', pii: 'NAME', confidence: 0.9 }, { name: 'email', type: 'VARCHAR', pii: 'EMAIL', confidence: 0.98 },
    { name: 'phone', type: 'VARCHAR', pii: 'PHONE', confidence: 0.95 }, { name: 'date_of_birth', type: 'DATE', pii: 'OTHER', confidence: 0.8 },
    { name: 'created_at', type: 'TIMESTAMP' },
  ] },
  { id: 'addresses', name: 'addresses', engine: 'MySQL 8', rows: 200, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'user_id', type: 'BIGINT' }, { name: 'line1', type: 'VARCHAR', pii: 'ADDRESS', confidence: 0.86 },
    { name: 'city', type: 'VARCHAR', pii: 'ADDRESS', confidence: 0.86 }, { name: 'postal_code', type: 'VARCHAR', pii: 'ADDRESS', confidence: 0.86 }, { name: 'country', type: 'VARCHAR' },
  ] },
  { id: 'sessions', name: 'sessions', engine: 'MySQL 8', rows: 400, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'user_id', type: 'BIGINT' }, { name: 'token_hash', type: 'CHAR', pii: 'IDENTIFIER', confidence: 0.88 },
    { name: 'ip_address', type: 'VARCHAR', pii: 'IDENTIFIER', confidence: 0.92 }, { name: 'user_agent', type: 'VARCHAR', pii: 'IDENTIFIER', confidence: 0.88 }, { name: 'created_at', type: 'TIMESTAMP' },
  ] },
  { id: 'orders', name: 'orders', engine: 'MySQL 8', rows: null, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'user_id', type: 'BIGINT' }, { name: 'amount', type: 'DECIMAL' }, { name: 'status', type: 'VARCHAR' },
    { name: 'shipping_phone', type: 'VARCHAR', pii: 'PHONE', confidence: 0.95 }, { name: 'created_at', type: 'TIMESTAMP' },
  ] },
  { id: 'order_items', name: 'order_items', engine: 'MySQL 8', rows: null, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'order_id', type: 'BIGINT' }, { name: 'sku', type: 'VARCHAR' }, { name: 'qty', type: 'INT' }, { name: 'price', type: 'DECIMAL' },
  ] },
  { id: 'payments', name: 'payments', engine: 'MySQL 8', rows: null, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'order_id', type: 'BIGINT' }, { name: 'user_id', type: 'BIGINT' },
    { name: 'card_last4', type: 'CHAR', pii: 'FINANCIAL', confidence: 0.88 }, { name: 'amount', type: 'DECIMAL' }, { name: 'created_at', type: 'TIMESTAMP' },
  ] },
  { id: 'invoices', name: 'invoices', engine: 'MySQL 8', rows: null, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'customer_id', type: 'BIGINT' }, { name: 'invoice_number', type: 'VARCHAR' },
    { name: 'billed_to_name', type: 'VARCHAR', pii: 'NAME', confidence: 0.9 }, { name: 'total', type: 'DECIMAL' }, { name: 'created_at', type: 'TIMESTAMP' },
  ] },
  { id: 'analytics_events', name: 'analytics_events', engine: 'MySQL 8', rows: null, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'user_id', type: 'BIGINT' }, { name: 'event_type', type: 'VARCHAR' },
    { name: 'ip_address', type: 'VARCHAR', pii: 'IDENTIFIER', confidence: 0.92 }, { name: 'created_at', type: 'TIMESTAMP' },
  ] },
  { id: 'support_tickets', name: 'support_tickets', engine: 'MySQL 8', rows: 66, columns: [
    { name: 'id', type: 'BIGINT' }, { name: 'customer_email', type: 'VARCHAR', pii: 'EMAIL', confidence: 0.98 },
    { name: 'subject', type: 'VARCHAR' }, { name: 'body', type: 'TEXT', pii: 'OTHER', confidence: 0.76 }, { name: 'created_at', type: 'TIMESTAMP' },
  ] },
];

export const demoRelations: RelationRecord[] = [
  { id: 'fk-address-user', from: 'users', to: 'addresses', label: 'user_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-session-user', from: 'users', to: 'sessions', label: 'user_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-order-user', from: 'users', to: 'orders', label: 'user_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-items-order', from: 'orders', to: 'order_items', label: 'order_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-payment-order', from: 'orders', to: 'payments', label: 'order_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-payment-user', from: 'users', to: 'payments', label: 'user_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-invoice-user', from: 'users', to: 'invoices', label: 'customer_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'fk-analytics-user', from: 'users', to: 'analytics_events', label: 'user_id', type: 'FOREIGN_KEY', confidence: 1 },
  { id: 'inferred-ticket-email', from: 'users', to: 'support_tickets', label: 'email · 100%', type: 'INFERRED', confidence: 1 },
  { id: 'inferred-order-phone', from: 'users', to: 'orders', label: 'phone · 100%', type: 'INFERRED', confidence: 1 },
];

export const initialRequests = [
  { id: 'ER-2048', subject: 'samira.patel.042@example.com', source: 'Demo MySQL', status: 'Awaiting approval' as const, created: '2 min ago' },
  { id: 'ER-2047', subject: 'USER_1187', source: 'Demo MySQL', status: 'Plan ready' as const, created: '18 min ago' },
  { id: 'ER-2046', subject: 'ravi.shah.113@example.com', source: 'Demo MySQL', status: 'Verified' as const, created: 'Yesterday' },
];