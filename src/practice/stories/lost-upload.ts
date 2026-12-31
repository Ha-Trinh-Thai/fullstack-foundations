import type { Story } from '../types';
import { chokedApi } from './lost-upload/choked-api';
import { fakePhoto } from './lost-upload/fake-photo';
import { forgottenParts } from './lost-upload/forgotten-parts';
import { openInvoices } from './lost-upload/open-invoices';
import { restartFromZero } from './lost-upload/restart-from-zero';
import { waitingPhoto } from './lost-upload/waiting-photo';

export const lostUpload: Story = {
  id: 'lost-upload',
  title: 'The Lost Upload',
  topic: 'File uploads',
  summary: 'Customers and sellers send photos, videos and documents, and six things go wrong along the way.',
  intro:
    'Your online shop now takes files: product videos from sellers, review photos from customers and invoices to download. Behind it are a web app, an Express API, a Postgres database and a file store. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'devops',
  scenarios: [chokedApi, restartFromZero, openInvoices, fakePhoto, waitingPhoto, forgottenParts],
};
