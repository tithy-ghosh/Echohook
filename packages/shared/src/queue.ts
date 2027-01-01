// Shared between api (producer) and worker (consumer). Both must use the same name.
export const DELIVERY_QUEUE_NAME = 'deliveries';

export interface DeliveryJobData {
  eventId: string;
  routeId: string;
}