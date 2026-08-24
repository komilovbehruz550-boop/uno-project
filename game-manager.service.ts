import { Injectable } from '@nestjs/common';
import { GameManager } from './uno-game';

@Injectable()
export class GameManagerService extends GameManager {}
