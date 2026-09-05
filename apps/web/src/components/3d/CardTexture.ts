import * as THREE from "three";
import { Card } from "@liars-truco/shared";

const textureCache = new Map<string, THREE.Texture>();
let backTextureCache: THREE.Texture | null = null;
const loader = new THREE.TextureLoader();

export function getCardFrontTexture(card: Card): THREE.Texture {
  const key = `${card.suit}_${card.value}`;
  if (textureCache.has(key)) {
    return textureCache.get(key)!;
  }

  const texture = loader.load(`/cards/${card.suit}_${card.value}.png`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  textureCache.set(key, texture);
  return texture;
}

export function getCardBackTexture(): THREE.Texture {
  if (backTextureCache) return backTextureCache;

  const texture = loader.load(`/cards/back.png`);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  backTextureCache = texture;
  return texture;
}
