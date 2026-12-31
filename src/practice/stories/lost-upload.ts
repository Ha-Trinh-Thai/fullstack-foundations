import type { Story } from '../types';
import { chokedApi } from './lost-upload/choked-api';
import { deletedFolder } from './lost-upload/deleted-folder';
import { fakePhoto } from './lost-upload/fake-photo';
import { forgottenParts } from './lost-upload/forgotten-parts';
import { giantBody } from './lost-upload/giant-body';
import { heavyThumbnails } from './lost-upload/heavy-thumbnails';
import { oldPhotoStays } from './lost-upload/old-photo-stays';
import { openInvoices } from './lost-upload/open-invoices';
import { restartFromZero } from './lost-upload/restart-from-zero';
import { sameFilename } from './lost-upload/same-filename';
import { sameManual } from './lost-upload/same-manual';
import { waitingPhoto } from './lost-upload/waiting-photo';

export const lostUpload: Story = {
  id: 'lost-upload',
  title: 'The Lost Upload',
  topic: 'File uploads',
  summary: 'Customers and sellers send photos, videos and documents, and twelve things go wrong along the way.',
  intro:
    'Your online shop now takes files: product videos, photos and manuals from sellers, review photos from customers and invoices to download. Behind it are a web app, an Express API, a Postgres database and a file store. Look at the evidence, pick a fix and watch what it does. All figures here are invented for the story.',
  color: 'devops',
  scenarios: [
    chokedApi,
    restartFromZero,
    openInvoices,
    fakePhoto,
    waitingPhoto,
    forgottenParts,
    sameManual,
    giantBody,
    oldPhotoStays,
    sameFilename,
    heavyThumbnails,
    deletedFolder,
  ],
};
