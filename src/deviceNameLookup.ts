import { type SimpleLogger } from "@lmstudio/lms-common";
import { type LMStudioClient } from "@lmstudio/sdk";

export interface DeviceNameLookup {
  localDeviceName: string | null;
  remoteDeviceNameByIdentifier: Map<string, string>;
}

interface GetDeviceLabelOpts {
  deviceIdentifier: string | undefined;
  deviceNameLookup: DeviceNameLookup;
}

export async function getDeviceNameLookup(
  client: LMStudioClient,
  logger: SimpleLogger,
): Promise<DeviceNameLookup> {
  try {
    const status = await client.repository.lmLink.status();
    const remoteDeviceNameByIdentifier = new Map<string, string>();
    for (const peer of status.peers) {
      remoteDeviceNameByIdentifier.set(peer.deviceIdentifier, peer.deviceName);
    }
    return {
      localDeviceName: status.deviceName,
      remoteDeviceNameByIdentifier,
    };
  } catch (error) {
    logger.debug("Failed to fetch LM Link status:", error);
    return {
      localDeviceName: null,
      remoteDeviceNameByIdentifier: new Map<string, string>(),
    };
  }
}

export function getDeviceLabel({ deviceIdentifier, deviceNameLookup }: GetDeviceLabelOpts): string {
  if (deviceIdentifier === undefined) {
    if (deviceNameLookup.localDeviceName !== null) {
      return deviceNameLookup.localDeviceName;
    }
    return "local";
  }
  const remoteDeviceName =
    deviceNameLookup.remoteDeviceNameByIdentifier.get(deviceIdentifier) ?? null;
  if (remoteDeviceName !== null) {
    return remoteDeviceName;
  }
  return formatUnknownDeviceIdentifier(deviceIdentifier);
}

function formatUnknownDeviceIdentifier(deviceIdentifier: string): string {
  const tailLength = 6;
  if (deviceIdentifier.length <= tailLength) {
    return `remote:${deviceIdentifier}`;
  }
  const suffix = deviceIdentifier.slice(-tailLength);
  return `remote:${suffix}`;
}
