// The bed end of the living room: the bed and a desk.
import { bed, bedside, bedsideDrawer, desk } from './set'

export const jobs = [[bed, 'bed'], [bedside, 'bed'], [desk, 'desk']]

export const bedroomParts = (M) => ({ bedside: bedsideDrawer(M) })
