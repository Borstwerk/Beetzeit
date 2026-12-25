import type { Source } from '../types';

export const SOURCES: Readonly<Record<string, Source>> = {
  'sbb-fruchtfolge': {
    title: 'Merkblatt „Fruchtfolgen im Gemüsebau“, Südtiroler Bauernbund',
    url: 'https://www.sbb.it/public/fileadmin/user_upload/Innovation/Hauptseite_Innovation/INNOProdukte/221123_Fruchtfolge.pdf',
  },
  'lwg-2104': {
    title: 'Merkblatt 2104 „Mischkulturen im Gemüsegarten“, Bayerische Gartenakademie, 2020',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2104-2020.pdf',
  },
  praxis: { title: 'Erfahrungswerte aus verbreiteten Mischkulturtabellen, Wirkung nicht nachgewiesen' },
};
