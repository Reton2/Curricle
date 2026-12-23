package idos

// DTOConverter is implemented by internal data objects that convert to a DTO.
type DTOConverter[D any] interface {
	ToDTO() D
}

// ToDTOs converts a slice of IDOs into a slice of DTOs.
func ToDTOs[D any, I DTOConverter[D]](items []I) []D {
	out := make([]D, len(items))
	for i, item := range items {
		out[i] = item.ToDTO()
	}
	return out
}
