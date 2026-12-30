import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon pet svjetova: jedanaest jeftinijih stupnjeva.
provjeri('6-8', loadoutOf({ mac: 8, oklop: 6, zdravlje: 4 }));
