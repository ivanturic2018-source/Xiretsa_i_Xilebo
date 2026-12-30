import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon tri svijeta: osam jeftinijih stupnjeva.
provjeri('4-3', loadoutOf({ mac: 6, oklop: 4, zdravlje: 3 }));
