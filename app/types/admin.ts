// A user as admin tools list and pick them (GET /api/admin/users)
export interface AdminUserOption {
  id: string
  full_name: string | null
  email: string
  discord: string | null
  supporter_link_code?: string | null
  avatar?: string | null
}
