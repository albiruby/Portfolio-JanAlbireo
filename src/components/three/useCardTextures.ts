"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

/** Decodes off the main thread. WebGL wants the picture upside down, so it is flipped here once. */
async function decode(url: string) {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return createImageBitmap(await res.blob(), { imageOrientation: "flipY", colorSpaceConversion: "none" });
}

function fill(gl: THREE.WebGLRenderer, texture: THREE.Texture, image: ImageBitmap) {
  texture.image = image;
  texture.needsUpdate = true;
  gl.initTexture(texture);
}

/**
 * One texture per project card. They start black and are uploaded one per frame, nearest to the
 * first card first: sending all of them at once froze phones for more than a second.
 */
export function useCardTextures(urls: string[]) {
  const gl = useThree((s) => s.gl);
  const textures = useMemo(
    () =>
      urls.map(() => {
        const t = new THREE.Texture();
        t.flipY = false;
        return t;
      }),
    [urls],
  );

  useEffect(() => {
    let live = true;
    const images = urls.map((u) => decode(u).catch(() => null));
    const order = urls.map((_, i) => i).sort((a, b) => Math.min(a, urls.length - a) - Math.min(b, urls.length - b));
    (async () => {
      for (const i of order) {
        const image = await images[i];
        await nextFrame();
        if (live && image) fill(gl, textures[i], image);
        else image?.close();
      }
    })();
    return () => {
      live = false;
      textures.forEach((t) => t.dispose());
    };
  }, [gl, urls, textures]);

  return textures;
}
