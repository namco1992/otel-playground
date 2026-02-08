package types

type RunRequest struct {
	Config string    `json:"config"`
	Input  InputData `json:"input"`
}

type InputData struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

type TapResult struct {
	Type string        `json:"type"`
	Data []interface{} `json:"data"`
}

type RunResponse struct {
	Success    bool                  `json:"success"`
	TapResults map[string]*TapResult `json:"tapResults,omitempty"`
	Error      *ErrorInfo            `json:"error,omitempty"`
}

type ErrorInfo struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Details string `json:"details,omitempty"`
}
