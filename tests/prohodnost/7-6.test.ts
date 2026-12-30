import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja nakon šest svjetova: trinaest jeftinijih stupnjeva.
provjeri('7-6', loadoutOf({ mac: 10, oklop: 8, zdravlje: 4 }));
