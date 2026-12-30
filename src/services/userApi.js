import {
  createCloudProfile,
  deleteCloudProfile,
  renameCloudProfile,
} from '../platform/web/fetchCloudProfile.js'

export async function createUser(payload) {
  return createCloudProfile(payload)
}

export async function updateUser(userId, { name }) {
  return renameCloudProfile(userId, name)
}

export async function deleteUser(userId) {
  return deleteCloudProfile(userId)
}
