import type { ComponentType } from "react";
import type { PlayerState, SpatialChatMessage, Vec3 } from "../../party/protocol";

export type { PlayerState, SpatialChatMessage, Vec3 };

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PortalDefinition {
  id: string;
  label: string;
  position: Vec3;
  rotationY?: number;
  targetRoomSlug: string;
  /** Shown if targetRoomSlug has not been built by a contributor yet */
  comingSoonPrompt?: string;
}

export interface RoomComponentProps {
  roomSlug: string;
}

export interface RoomDefinition {
  slug: string;
  title: string;
  description: string;
  spawnPosition: Vec3;
  bounds: RoomBounds;
  ambientColor?: string;
  skyColor?: string;
  portals?: PortalDefinition[];
  Component: ComponentType<RoomComponentProps>;
}

export interface InteractableComponentProps {
  slug: string;
  isNear: boolean;
  isOpen: boolean;
  openOverlay: () => void;
  closeOverlay: () => void;
}

export interface InteractableOverlayProps {
  slug: string;
  onClose: () => void;
}

export interface InteractableDefinition {
  slug: string;
  roomSlug: string;
  title: string;
  promptLabel?: string;
  position: Vec3;
  interactionRadius?: number;
  Component: ComponentType<InteractableComponentProps>;
  Overlay?: ComponentType<InteractableOverlayProps>;
}

export interface SpatialChatEntry extends SpatialChatMessage {
  distance: number;
  /** 0..1 attenuation based on 3D distance from the local player */
  clarity: number;
}
