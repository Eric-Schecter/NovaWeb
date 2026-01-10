import { SceneRenderer } from 'renderer';
import { GraphicsDevice } from "@eric-schecter/graphics";

async function init(): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    document.body.appendChild(canvas);

    const graphicsDevie = await GraphicsDevice.create(canvas);

    const sceneRenderer = new SceneRenderer(graphicsDevie);

    sceneRenderer.render();
}

init().catch((err) => console.error(err));
