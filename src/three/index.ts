import { HandSceneController } from './HandSceneController';

if (typeof window !== 'undefined') {
  (window as any).HandSceneController = HandSceneController;
}

export { HandSceneController };
export default HandSceneController;
