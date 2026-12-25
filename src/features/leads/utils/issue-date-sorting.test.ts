import assert from 'node:assert/strict';
import test from 'node:test';

import { sortByJalaliIssueDate } from './issue-date-sorting';

interface InvoiceFixture {
  id: string;
  issueDate: string;
  createdAt: string;
}

function sortedIds(invoices: InvoiceFixture[]) {
  return sortByJalaliIssueDate(
    invoices,
    (invoice) => invoice.issueDate,
    (invoice) => invoice.createdAt
  ).map((invoice) => invoice.id);
}

test('sorts Jalali issue dates newest first', () => {
  const invoices: InvoiceFixture[] = [
    { id: 'old', issueDate: '1405/08/29', createdAt: '2026-11-20T08:00:00.000Z' },
    { id: 'new', issueDate: '1405/09/02', createdAt: '2026-11-23T08:00:00.000Z' },
    { id: 'middle', issueDate: '1405/09/01', createdAt: '2026-11-22T08:00:00.000Z' },
  ];

  assert.deepEqual(sortedIds(invoices), ['new', 'middle', 'old']);
});

test('accepts Persian digits and uses creation time to break date ties', () => {
  const invoices: InvoiceFixture[] = [
    { id: 'first', issueDate: '۱۴۰۵/۰۹/۰۲', createdAt: '2026-11-23T08:00:00.000Z' },
    { id: 'second', issueDate: '1405/09/02', createdAt: '2026-11-24T08:00:00.000Z' },
  ];

  assert.deepEqual(sortedIds(invoices), ['second', 'first']);
});

test('puts records without a valid issue date after dated records', () => {
  const invoices: InvoiceFixture[] = [
    { id: 'undated', issueDate: '', createdAt: '2026-12-01T08:00:00.000Z' },
    { id: 'dated', issueDate: '1405/09/02', createdAt: '2026-11-24T08:00:00.000Z' },
  ];

  assert.deepEqual(sortedIds(invoices), ['dated', 'undated']);
});
