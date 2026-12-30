import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon pet svjetova: jedanaest jeftinijih stupnjeva.
provjeri('6-5', loadoutOf({ mac: 8, oklop: 6, zdravlje: 4 }));
