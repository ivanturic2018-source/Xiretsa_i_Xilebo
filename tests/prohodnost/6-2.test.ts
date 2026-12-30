import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon pet svjetova: jedanaest jeftinijih stupnjeva.
provjeri('6-2', loadoutOf({ mac: 8, oklop: 6, zdravlje: 4 }));
