import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon sedam svjetova: četrnaest jeftinijih stupnjeva.
provjeri('8-1', loadoutOf({ mac: 10, oklop: 8, zdravlje: 5 }));
