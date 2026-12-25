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
  'lwg-termine': {
    title: '„Sä- und Pflanztermine auf einen Blick“, Bayerische Gartenakademie, 2018',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/sae_und_pflanztermine.pdf',
  },
  'lwg-2102': {
    title: 'Merkblatt 2102 „Gemüsearten zur Nachkultur“, Bayerische Gartenakademie, 2016',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2012-2016.pdf',
  },
  'lwg-gemuese': {
    title: '„Gemüse und Kräuter“, Bayerische Landesanstalt für Weinbau und Gartenbau, 2020',
    url: 'https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/merkblatt_gemuese_in.pdf',
  },
  'lwg-2166': {
    title: 'Merkblatt 2166 „Kräuter zum Frischverzehr“, Bayerische Gartenakademie, 2016',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2166-2016.pdf',
  },
  'lwg-2171': {
    title: 'Merkblatt 2171 „Aubergine“, Bayerische Gartenakademie, 2007',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2171_aubergine.pdf',
  },
  'lwg-2176': {
    title: 'Infoschrift „Rhabarber“, Bayerische Gartenakademie',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/infoschrift_rhabarber.pdf',
  },
  'lwg-2179': {
    title: 'Infoschrift „Bataten“, Bayerische Gartenakademie, 2016',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/bataten_s%C3%BC%C3%9Fkartoffeln.pdf',
  },
  'lwg-3182': {
    title: 'Infoschrift 3182 „Erdbeeren“, Bayerische Gartenakademie',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/erdbeeren_infoschrift_3182.pdf',
  },
  'lwg-steckruebe': {
    title: 'Gemüseblog zur Steckrübe, Bayerische Gartenakademie',
    url: 'https://www.lwg.bayern.de/gartenakademie/gartendokumente/gemueseblog/374827/index.php',
  },
  'rlp-hausgarten': {
    title: '„Kultur verschiedener Gemüsearten im Hausgarten“, Gartenakademie Rheinland-Pfalz, 2006',
    url: 'https://www.dlr-rnh.rlp.de/Internet/global/themen.nsf/857f32bab23bcd4cc1258195002d7ee3/63ddf8fb46aba087c12572f8004eab8e/$FILE/Gem%C3%BCsearten%20f%C3%BCr%20den%20Hausgarten.pdf',
  },
  'rlp-palmkohl': {
    title: '„Palmkohl“, Gartenakademie Rheinland-Pfalz',
    url: 'https://www.gartenakademie.rlp.de/Gartenakademie/-/Gemuese/Palmkohl-diePalmeimGemuese-oderStaudenbeet',
  },
  'bzl-1559': {
    title: '„Von Apfel bis Zucchini – Das Jahr im Garten“, Bundesinformationszentrum Landwirtschaft, 2019',
    url: 'https://epflicht.ulb.uni-bonn.de/download/pdf/609237',
  },
  'sachsen-gemuese': {
    title: '„Wenig bekannte Gemüsearten“, Sächsische Gartenakademie',
    url: 'https://publikationen.sachsen.de/bdb/artikel/15264/documents/42652',
  },
  'sachsen-kraeuter': {
    title: '„Der Pillnitzer Kräutergarten“, Sächsische Gartenakademie',
    url: 'https://publikationen.sachsen.de/bdb/artikel/13553/documents/15426',
  },
  'sachsen-fruehsaat': {
    title: '„Zeitige Gemüseaussaat im Freiland“, Sächsische Gartenakademie, 2019',
    url: 'https://www.gartenakademie.sachsen.de/download/Zeitige_Gemueseaussaat_im_Freiland.pdf',
  },
  'sachsen-schnittblumen': {
    title: '„Sommerschnittblumen“, Sächsische Gartenakademie',
    url: 'https://publikationen.sachsen.de/bdb/artikel/14327/documents/40482',
  },
  'nig-gruenduengung': {
    title: '„Gründüngung“, Natur im Garten, 2024',
    url: 'https://www.naturimgarten.at/files/content/files/gruenduengung.pdf',
  },
  dreschflegel: {
    title: '„Einsatzmöglichkeiten verschiedener Gründünger im Hausgarten“, Dreschflegel',
    url: 'https://www.dreschflegel-saatgut.de/infoblaetter/gruenduenger.pdf',
  },
  'meine-ernte': {
    title: '„Aussaat- und Pflanzkalender“, meine ernte, 2013',
    url: 'https://www.meine-ernte.de/fileadmin/fieldupload/Aussaat-_und_Pflanzkalender.pdf',
  },
  praxis: { title: 'Erfahrungswerte aus verbreiteten Mischkulturtabellen, Wirkung nicht nachgewiesen' },
};
