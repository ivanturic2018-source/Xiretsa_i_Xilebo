import { loadoutOf } from '../../src/config/economy';
import { provjeri } from './provjera';

// Skromna kupnja: dva najjeftinija stupnja, oko petine novca iz Svijeta 1.
provjeri('2-6', loadoutOf({ mac: 2, oklop: 0, zdravlje: 1 }));
