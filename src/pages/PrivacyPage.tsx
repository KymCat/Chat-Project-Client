import { Link } from "react-router-dom";
import { useAuth } from "../app/AuthProvider";

const EFFECTIVE_DATE = "2026년 12월 28일";

export function PrivacyPage() {
  const { accessToken } = useAuth();
  const returnPath = accessToken ? "/chat" : "/login";

  return (
    <main className="privacy-page">
      <article className="privacy-document">
        <header className="privacy-header">
          <div>
            <p className="privacy-command">$ system --privacy</p>
            <h1>서비스 운영 및 개인정보 안내</h1>
            <p>
              Veritas는 웹과 Windows 앱에서 채팅 서비스를 제공합니다.
              이 안내는 서비스에서 처리하는 정보와 이용 목적, 회원탈퇴 및 개인정보 요청 방법을 설명합니다.
            </p>
          </div>
          <Link className="privacy-return-link" to={returnPath}>
            <span aria-hidden="true">←</span>
            {accessToken ? "채팅으로 돌아가기" : "로그인으로 돌아가기"}
          </Link>
        </header>

        <nav className="privacy-index" aria-label="문서 목차">
          <a href="#processed-data">01 처리 정보</a>
          <a href="#purpose">02 이용 목적</a>
          <a href="#external-services">03 외부 서비스</a>
          <a href="#retention">04 보관 및 삭제</a>
          <a href="#cookies">05 인증 정보</a>
          <a href="#rights">06 회원탈퇴 및 문의</a>
        </nav>

        <div className="privacy-sections">
          <section id="processed-data" className="privacy-section">
            <p className="privacy-section-number">01</p>
            <div>
              <h2>처리하는 정보</h2>
              <dl className="privacy-data-list">
                <div>
                  <dt>이메일 가입 및 로그인</dt>
                  <dd>이메일 주소, 닉네임, 비밀번호를 해시한 값, 이메일 인증 및 마지막 로그인 시각</dd>
                </div>
                <div>
                  <dt>Google 로그인</dt>
                  <dd>Google 계정 식별자, 이메일, 표시 이름, 프로필 사진 URL</dd>
                </div>
                <div>
                  <dt>서비스 이용</dt>
                  <dd>채팅방 참여 정보, 친구 관계, 메시지 내용과 읽음 상태, 작성·수정·삭제 시각</dd>
                </div>
                <div>
                  <dt>이미지·첨부파일</dt>
                  <dd>프로필 사진, 채팅 첨부파일, 파일명, 형식, 크기와 저장 식별자</dd>
                </div>
                <div>
                  <dt>인증 정보</dt>
                  <dd>Access Token, Session ID, Refresh Token과 인증 만료 정보</dd>
                </div>
              </dl>
            </div>
          </section>

          <section id="purpose" className="privacy-section">
            <p className="privacy-section-number">02</p>
            <div>
              <h2>정보를 이용하는 목적</h2>
              <ul>
                <li>계정 관리, 로그인 유지 및 이메일 인증</li>
                <li>채팅방 참여, 실시간 메시지 전송, 메시지 이력 조회 및 친구 기능 제공</li>
                <li>프로필 사진 표시 및 파일 전송</li>
                <li>초대 링크 발급과 유효기간 관리</li>
                <li>중복 요청 제한, 오류 대응 및 서비스 안정성 유지</li>
              </ul>
            </div>
          </section>

          <section id="external-services" className="privacy-section">
            <p className="privacy-section-number">03</p>
            <div>
              <h2>연동되는 외부 서비스</h2>
              <div className="privacy-service-grid">
                <article>
                  <span>AUTH</span>
                  <h3>Google OAuth</h3>
                  <p>Google 로그인과 계정 연결, 이용자가 선택한 Google 프로필 사진 적용에 사용합니다.</p>
                </article>
                <article>
                  <span>EMAIL</span>
                  <h3>Amazon SES</h3>
                  <p>가입에 사용한 이메일 주소로 인증 코드를 발송합니다.</p>
                </article>
                <article>
                  <span>STORAGE</span>
                  <h3>Amazon S3</h3>
                  <p>업로드한 프로필 이미지와 채팅 첨부파일 저장에 사용됩니다.</p>
                </article>
              </div>
            </div>
          </section>

          <section id="retention" className="privacy-section">
            <p className="privacy-section-number">04</p>
            <div>
              <h2>보관 및 삭제</h2>
              <ul>
                <li>프로필 사진을 삭제하면 프로필에서 제거되고, 저장소의 파일은 별도 삭제 작업으로 처리됩니다.</li>
                <li>본인이 작성한 메시지를 삭제하면 서비스에 삭제 상태가 기록됩니다.</li>
                <li>메시지에 연결되지 않은 임시 첨부파일은 업로드 후 24시간이 지나면 정리 대상이 됩니다.</li>
                <li>초대 링크는 선택한 만료기간이 지나면 더 이상 사용할 수 없습니다.</li>
                <li>
                  회원탈퇴가 완료되면 계정이 탈퇴 상태로 전환되고 다시 로그인할 수 없습니다.
                  계정 정보, 메시지, 첨부파일은 탈퇴 이후에도 남아 있을 수 있습니다.
                </li>
              </ul>
              <p className="privacy-caution">
                계정 정보, 메시지, 첨부파일 및 백업의 보관 기간과 파기 방법
              </p>
            </div>
          </section>

          <section id="cookies" className="privacy-section">
            <p className="privacy-section-number">05</p>
            <div>
              <h2>로그인 쿠키와 Windows 앱</h2>
              <p>
                로그인 유지와 토큰 재발급을 위해 세션 식별자와 Refresh Token을 쿠키에 저장합니다.
                운영 환경의 인증 쿠키에는 <code>HttpOnly</code>, <code>Secure</code>,
                <code>SameSite=Lax</code>가 적용됩니다.
              </p>
              <p>
                Windows 앱을 제거하면 설치된 프로그램이 삭제됩니다.
                회원탈퇴는 서비스의 계정 설정에서 진행할 수 있습니다.
              </p>
            </div>
          </section>

          <section id="rights" className="privacy-section">
            <p className="privacy-section-number">06</p>
            <div>
              <h2>회원탈퇴 및 개인정보 문의</h2>
              <p>
                회원탈퇴는 계정 설정에서 회원탈퇴를 선택한 뒤 본인 확인을 거쳐 진행할 수 있습니다.
                개인정보의 열람·정정·삭제 및 처리정지 요청은 아래 문의처에서 접수합니다.
              </p>
              <p className="privacy-caution">
                개인정보 문의 연락처{" "}
                <a href="mailto:kohina1452@gmail.com">kohina1452@gmail.com</a>
              </p>
            </div>
          </section>
        </div>

        <footer className="privacy-footer">
          <span>시행일 {EFFECTIVE_DATE}</span>
          <span>VERITAS NETWORK / CHAT</span>
        </footer>
      </article>
    </main>
  );
}
