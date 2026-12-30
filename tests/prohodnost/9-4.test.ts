import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon osam svjetova: sve osim zadnjeg oklopa, ukupno četrnaest jeftinijih stupnjeva.
provjeri('9-4', loadoutOf({ mac: 10, oklop: 8, zdravlje: 5 }));
