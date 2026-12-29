// Shared constants and types for api, worker and dashboard.

export const SERVICE_NAME = 'webhook-relay-api';

export const EVENT_STATUS = {
  RECEIVED: 'received',
  QUEUED: 'queued',
  DELIVERING: 'delivering',
  DELIVERED: 'delivered',
  RETRYING: 'retrying',
  DEAD: 'dead',
} as const;

export type EventStatus = (typeof EVENT_STATUS)[keyof typeof EVENT_STATUS];