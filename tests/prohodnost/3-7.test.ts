import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja: šest jeftinijih stupnjeva, oko polovice novca iz prva dva svijeta.
provjeri('3-7', loadoutOf({ mac: 4, oklop: 2, zdravlje: 2 }));
