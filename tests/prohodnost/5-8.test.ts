import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon četiri svijeta: deset jeftinijih stupnjeva.
provjeri('5-8', loadoutOf({ mac: 6, oklop: 6, zdravlje: 4 }));
